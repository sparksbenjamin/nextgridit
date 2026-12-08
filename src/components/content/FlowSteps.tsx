type FlowStep = {
  title: string;
  text: string;
};

type FlowStepsProps = {
  label: string;
  steps: FlowStep[];
};

export function FlowSteps({ label, steps }: FlowStepsProps) {
  return (
    <ol className="flow-steps" aria-label={label}>
      {steps.map((step, index) => (
        <li key={step.title}>
          <span className="flow-step-index" aria-hidden="true">
            {index + 1}
          </span>
          <div>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
