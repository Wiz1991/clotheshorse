// The way from a zod schema to JSON that a model can be held to, and back.

export interface JsonSchema {
  type?: string;
  properties?: Record<string, JsonSchema>;
  required?: string[];
  items?: JsonSchema;
  anyOf?: JsonSchema[];
  oneOf?: JsonSchema[];
  additionalProperties?: boolean | JsonSchema;
  [keyword: string]: unknown;
}

/** Every field is asked for and may be null: some services insist on that, and newer models skip an optional one even when they know it. withoutNulls() takes the nulls out again. */
export function strictSchema(schema: JsonSchema): JsonSchema {
  if (!schema || typeof schema !== 'object') {
    return schema;
  }
  const copy: JsonSchema = Object.fromEntries(
    Object.entries(schema)
      .filter(([keyword]) => keyword !== 'default' && keyword !== '$schema')
      .map(([keyword, value]) => [
        keyword === 'oneOf' ? 'anyOf' : keyword,
        strictValue(keyword, value),
      ]),
  );
  return copy.properties ? withEveryFieldRequired(copy, copy.properties) : copy;
}
function strictValue(keyword: string, value: unknown): unknown {
  if (keyword === 'properties' || keyword === '$defs') {
    return mapFields(value as Record<string, JsonSchema>, (_name, field) => strictSchema(field));
  }
  if (['items', 'anyOf', 'oneOf', 'allOf'].includes(keyword)) {
    return Array.isArray(value) ? value.map(strictSchema) : strictSchema(value as JsonSchema);
  }
  return value;
}
function withEveryFieldRequired(
  schema: JsonSchema,
  properties: Record<string, JsonSchema>,
): JsonSchema {
  const required = new Set(schema.required ?? []);
  const isNullable = (field: JsonSchema) =>
    (field.anyOf ?? []).some(option => option.type === 'null');
  return {
    ...schema,
    properties: mapFields(properties, (name, field) =>
      required.has(name) || isNullable(field) ? field : { anyOf: [field, { type: 'null' }] },
    ),
    required: Object.keys(properties),
    additionalProperties: false,
  };
}
const mapFields = (
  fields: Record<string, JsonSchema>,
  change: (name: string, field: JsonSchema) => JsonSchema,
) => Object.fromEntries(Object.entries(fields).map(([name, field]) => [name, change(name, field)]));

/** Takes out the nulls of fields that may be missing. */
export function withoutNulls(schema: JsonSchema | undefined, value: unknown): unknown {
  if (!schema || value === null || typeof value !== 'object') {
    return value;
  }
  const shape = shapeOf(schema, value);
  if (Array.isArray(value)) {
    return value.map(entry => withoutNulls(shape?.items, entry));
  }
  const properties = shape?.properties;
  if (!properties) {
    return value;
  }
  const required = new Set(shape.required ?? []);
  const isLeftOut = (name: string, field: unknown) =>
    field === null && properties[name] && !required.has(name);
  return Object.fromEntries(
    Object.entries(value)
      .filter(([name, field]) => !isLeftOut(name, field))
      .map(([name, field]) => [name, withoutNulls(properties[name], field)]),
  );
}
/** The part of the schema that describes this object or list. One that may be null, or be one of several things, has its shapes a level deeper. */
function shapeOf(schema: JsonSchema, value: object): JsonSchema | undefined {
  const keyword = Array.isArray(value) ? 'items' : 'properties';
  const shapes = optionsOf(schema).filter(option => option[keyword]);
  return shapes.find(shape => hasItsConstants(shape, value)) ?? shapes[0];
}
const optionsOf = (schema: JsonSchema): JsonSchema[] => {
  const options = schema.anyOf ?? schema.oneOf;
  return options ? options.flatMap(optionsOf) : [schema];
};
/** Whether the fixed values that tell one shape from another are there, such as kind: "trip". */
const hasItsConstants = (shape: JsonSchema, value: object) =>
  Object.entries(shape.properties ?? {}).every(
    ([name, field]) =>
      field.const === undefined || field.const === (value as Record<string, unknown>)[name],
  );

/** Free-form keys cannot be described to the structured output feature. */
export function hasFreeKeys(schema: unknown): boolean {
  if (!schema || typeof schema !== 'object') {
    return false;
  }
  if (Array.isArray(schema)) {
    return schema.some(hasFreeKeys);
  }
  return (
    typeof (schema as JsonSchema).additionalProperties === 'object' ||
    Object.values(schema).some(hasFreeKeys)
  );
}

/** The JSON in an answer, also when there are thoughts, a code block or talk around it. */
export function parseAnswer(answer: string): unknown {
  const text = answer.replace(/<think>[\s\S]*?<\/think>/g, '').replace(/^\s*```\w*|```\s*$/g, '');
  try {
    return JSON.parse(text);
  } catch {
    const start = text.search(/[[{]/);
    const end = Math.max(text.lastIndexOf('}'), text.lastIndexOf(']'));
    if (start < 0 || end <= start) {
      throw new Error('not JSON');
    }
    return JSON.parse(text.slice(start, end + 1));
  }
}
