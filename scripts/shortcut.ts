// The Shortcut that puts Komoda in the share menu of an iPhone, written out as the file that Apple's app reads.
// iPhones only take one that Apple has signed, which needs a Mac that is signed in to iCloud. After a change here, run this on one:
//   node scripts/shortcut.ts /tmp/Komoda.plist
//   shortcuts sign --mode anyone --input /tmp/Komoda.plist --output Komoda.shortcut
// Then put it into the data folder of the server, beside dresser.db. It is not in the repository: its certificate may lead Apple to whoever signed it.
// The same steps by hand are in docs/GUIDE.md, "From the share menu".
import { randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';

type Plist = string | number | boolean | Plist[] | { [key: string]: Plist };
type Parameters = { [key: string]: Plist };

/* ---------- values ---------- */
/** Where a value that is only known while it runs stands in a text. */
const SPOT = '\ufffc';
const INPUT = { Type: 'ExtensionInput' };
const REPEATED = { Type: 'Variable', VariableName: 'Repeat Item' };

const attach = (value: Plist): Plist => ({
  Value: value,
  WFSerializationType: 'WFTextTokenAttachment',
});
const text = (value: string | { [key: string]: Plist }): Plist => ({
  Value:
    typeof value === 'string'
      ? { string: value, attachmentsByRange: {} }
      : { string: SPOT, attachmentsByRange: { '{0, 1}': value } },
  WFSerializationType: 'WFTextTokenString',
});
const fields = (items: Plist[]): Plist => ({
  Value: { WFDictionaryFieldValueItems: items },
  WFSerializationType: 'WFDictionaryFieldValue',
});
const textField = (key: string, value: { [key: string]: Plist }): Plist => ({
  WFItemType: 0,
  WFKey: text(key),
  WFValue: text(value),
});
const fileField = (key: string, value: Plist): Plist => ({
  WFItemType: 5,
  WFKey: text(key),
  WFValue: { Value: attach(value), WFSerializationType: 'WFTokenAttachmentParameterState' },
});

/* ---------- steps ---------- */
const steps: Plist[] = [];

/** Adds a step and gives what comes out of it. */
function step(name: string, output: string, parameters: Parameters) {
  const id = randomUUID().toUpperCase();
  steps.push({
    WFWorkflowActionIdentifier: `is.workflow.actions.${name}`,
    WFWorkflowActionParameters: { UUID: id, ...parameters },
  });
  return { Type: 'ActionOutput', OutputUUID: id, OutputName: output };
}

/** A step with a start, parts and an end, which find each other by an id. */
function block(name: string, output: string) {
  const GroupingIdentifier = randomUUID().toUpperCase();
  const add = (mode: number, parameters: Parameters = {}) =>
    step(name, output, { GroupingIdentifier, WFControlFlowMode: mode, ...parameters });
  return {
    start: (parameters: Parameters) => add(0, parameters),
    part: (parameters?: Parameters) => add(1, parameters),
    end: () => add(2),
  };
}

const HAS_ANY_VALUE = 100;
const say = (words: { [key: string]: Plist }) =>
  step('notification', 'Notification', {
    WFNotificationActionTitle: 'Komoda',
    WFNotificationActionBody: text(words),
    WFNotificationActionSound: false,
  });

// the first step holds the address, which is asked for when the Shortcut is added
const address = step('gettext', 'Text', { WFTextActionText: '' });
const links = step('detect.link', 'URLs', { WFInput: text(INPUT) });

const isLink = block('conditional', 'If Result');
isLink.start({
  WFInput: { Type: 'Variable', Variable: attach(links) },
  WFCondition: HAS_ANY_VALUE,
});
const choice = block('choosefrommenu', 'Menu Result');
choice.start({ WFMenuPrompt: 'Komoda', WFMenuItems: ['Mine', 'Wanted'] });
choice.part({ WFMenuItemTitle: 'Mine' });
step('gettext', 'Text', { WFTextActionText: 'own' });
choice.part({ WFMenuItemTitle: 'Wanted' });
step('gettext', 'Text', { WFTextActionText: 'want' });
const chosen = choice.end();
say(
  step('downloadurl', 'Contents of URL', {
    WFURL: text(address),
    WFHTTPMethod: 'POST',
    WFHTTPBodyType: 'JSON',
    WFJSONValues: fields([textField('text', links), textField('to', chosen)]),
  }),
);
isLink.part();
const eachPhoto = block('repeat.each', 'Repeat Results');
eachPhoto.start({ WFInput: attach(INPUT) });
// the server cannot read HEIC, and where a photo was taken is nobody's business
const picture = step('image.convert', 'Converted Image', {
  WFInput: attach(REPEATED),
  WFImageFormat: 'JPEG',
  WFImagePreserveMetadata: false,
});
step('downloadurl', 'Contents of URL', {
  WFURL: text(address),
  WFHTTPMethod: 'POST',
  WFHTTPBodyType: 'Form',
  WFFormValues: fields([fileField('file', picture)]),
});
const answers = eachPhoto.end();
say(
  step('getitemfromlist', 'Item from List', {
    WFInput: attach(answers),
    WFItemSpecifier: 'Last Item',
  }),
);
isLink.end();

/* ---------- the file ---------- */
const shortcut: Plist = {
  WFWorkflowClientVersion: '4018.0.4',
  WFWorkflowMinimumClientVersion: 900,
  WFWorkflowMinimumClientVersionString: '900',
  WFWorkflowIcon: { WFWorkflowIconStartColor: 255, WFWorkflowIconGlyphNumber: 61440 },
  WFWorkflowTypes: ['ActionExtension'],
  WFQuickActionSurfaces: [],
  WFWorkflowInputContentItemClasses: [
    'WFURLContentItem',
    'WFStringContentItem',
    'WFImageContentItem',
  ],
  WFWorkflowOutputContentItemClasses: [],
  WFWorkflowImportQuestions: [
    {
      ActionIndex: 0,
      Category: 'Parameter',
      ParameterKey: 'WFTextActionText',
      DefaultValue: '',
      Text: 'Paste the address from Komoda',
    },
  ],
  WFWorkflowHasShortcutInputVariables: true,
  WFWorkflowHasOutputFallback: false,
  WFWorkflowActions: steps,
};

const escape = (words: string) =>
  words.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
function write(value: Plist): string {
  if (typeof value === 'string') {
    return `<string>${escape(value)}</string>`;
  }
  if (typeof value === 'number') {
    return `<integer>${value}</integer>`;
  }
  if (typeof value === 'boolean') {
    return value ? '<true/>' : '<false/>';
  }
  if (Array.isArray(value)) {
    return `<array>${value.map(write).join('')}</array>`;
  }
  const entries = Object.entries(value).map(
    ([key, held]) => `<key>${escape(key)}</key>${write(held)}`,
  );
  return `<dict>${entries.join('')}</dict>`;
}

const target = process.argv[2];
if (!target) {
  throw new Error('Say where to write it: node scripts/shortcut.ts /tmp/Komoda.plist');
}
writeFileSync(
  target,
  `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0">${write(shortcut)}</plist>\n`,
);
