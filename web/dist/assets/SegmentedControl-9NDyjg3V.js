import { fi as e, yr as n, li as t } from './index-BPINVgin.js';

var r = e();
var i = t(
  `whitespace-nowrap transition-colors duration-200 [-webkit-tap-highlight-color:transparent] not-first:border-l aria-pressed:text-primary-foreground`,
  {
    variants: {
      size: { default: `h-11 px-4 text-sm pointer-fine:h-9`, big: `h-14 px-5 text-base` },
    },
    defaultVariants: { size: `default` },
  },
);
var a = ({ value: e, onChange: t, options: a, label: o, size: s }) =>
  r.jsxs(`div`, {
    className: `relative isolate inline-flex max-w-full justify-self-start overflow-x-auto rounded-md border`,
    role: `group`,
    'aria-label': o,
    children: [
      a.map(([n, a]) =>
        r.jsx(
          `button`,
          {
            type: `button`,
            'aria-pressed': n === e,
            onClick: () => t(n),
            className: i({ size: s }),
            children: a,
          },
          n,
        ),
      ),
      r.jsx(n, { chosen: `[aria-pressed=true]`, className: `bg-primary` }),
    ],
  });

export { a as t };
