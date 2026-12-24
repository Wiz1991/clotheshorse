// Buttons to answer the assistant with. One question is answered with a tap; several are asked one after the other and sent together.
import { Questionnaire } from '@shadcn/react/questionnaire';
import type { ChatCard, Item } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { Button } from '../../components/ui/button.tsx';
import { useApp } from '../../lib/store.tsx';
import { say } from './conversation.ts';

type Questions = Extract<ChatCard, { kind: 'choices' }>['questions'];
type Choice = Questions[number]['choices'][number];

const Picture = ({ item }: { item: Item }) => (
  <span className="h-14 w-11 shrink-0 bg-tile p-1">
    <GarmentPicture
      item={item}
      width={160}
      alt=""
      className="size-full object-contain [&.photo]:object-cover"
    />
  </span>
);

function ChoiceText({ choice }: { choice: Choice }) {
  const { byId } = useApp();
  const item = choice.item && byId(choice.item);
  return (
    <>
      {item && <Picture item={item} />}
      <span className="min-w-0 break-words whitespace-normal">{choice.label}</span>
    </>
  );
}

function OneQuestion({ question, choices }: Questions[number]) {
  return (
    <div role="group" aria-label={question} className="flex flex-wrap gap-2">
      {choices.map(choice => (
        <Button
          key={choice.label}
          type="button"
          variant="outline"
          className="h-auto! min-h-11 max-w-full gap-3 py-1.5 text-left font-normal"
          onClick={() => void say(choice.label, choice.item)}
        >
          <ChoiceText choice={choice} />
        </Button>
      ))}
    </div>
  );
}

const LINE =
  'flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3 py-1.5 text-sm has-checked:border-foreground has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50';

function SeveralQuestions({ questions }: { questions: Questions }) {
  const items = questions.map(({ choices }, index) => ({
    name: String(index),
    required: true,
    choices: choices.map(({ label }) => ({ value: label })),
  }));
  const send = (form: HTMLFormElement) => {
    const answers = new FormData(form);
    void say(
      questions
        .map(({ question }, index) => `${question} ${answers.get(String(index))}`)
        .join('\n'),
    );
  };
  return (
    <Questionnaire.Root
      items={items}
      aria-label="Questions"
      className="grid gap-4 rounded-lg border p-4"
      onSubmit={event => {
        event.preventDefault();
        send(event.currentTarget);
      }}
    >
      {questions.map(({ question, choices }, index) => (
        <Questionnaire.Item key={question} name={String(index)} required>
          <Questionnaire.Title className="mb-3 text-sm font-medium">{question}</Questionnaire.Title>
          <Questionnaire.Choices className="grid gap-2">
            {choices.map(choice => (
              <Questionnaire.Choice key={choice.label} value={choice.label} className={LINE}>
                <Questionnaire.ChoiceInput className="accent-foreground" />
                <Questionnaire.ChoiceLabel className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                  <ChoiceText choice={choice} />
                </Questionnaire.ChoiceLabel>
              </Questionnaire.Choice>
            ))}
          </Questionnaire.Choices>
        </Questionnaire.Item>
      ))}
      <div className="flex justify-end gap-2">
        <Questionnaire.Previous render={<Button variant="outline" />}>Back</Questionnaire.Previous>
        <Questionnaire.Next render={<Button />}>Next</Questionnaire.Next>
        <Questionnaire.Submit render={<Button />}>Send</Questionnaire.Submit>
      </div>
    </Questionnaire.Root>
  );
}

/** `isOpen`: nothing was said since. Afterwards the answer stands in the conversation, and the buttons are gone. */
export function ChoicesCard({ questions, isOpen }: { questions: Questions; isOpen: boolean }) {
  if (!isOpen) {
    return null;
  }
  return questions.length === 1 ? (
    <OneQuestion {...questions[0]} />
  ) : (
    <SeveralQuestions questions={questions} />
  );
}
