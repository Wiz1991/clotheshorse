import { t as n } from './GarmentPicture-DW-3Njxq.js';
import { fi as e, pi as t } from './index-BPINVgin.js';

var r = e();
var i = 3;
var a = 5;
var o = ({ items: e }) =>
  r.jsxs(`div`, {
    className: `flex shrink-0 gap-1`,
    children: [
      e.slice(0, a).map((e, a) =>
        r.jsx(
          `span`,
          {
            className: t(`h-14 w-11 bg-tile p-0.5`, a >= i && `max-sm:hidden`),
            title: e.name,
            children: r.jsx(n, { item: e, width: 160, className: `size-full object-contain` }),
          },
          e.id,
        ),
      ),
      e.length > i &&
        r.jsxs(`span`, {
          className: t(
            `grid h-14 w-7 place-items-center text-[13px] text-muted-foreground`,
            e.length <= a && `sm:hidden`,
          ),
          children: [
            r.jsxs(`span`, { className: `sm:hidden`, children: [`+`, e.length - i] }),
            r.jsxs(`span`, { className: `max-sm:hidden`, children: [`+`, e.length - a] }),
          ],
        }),
    ],
  });

export { o as t };
