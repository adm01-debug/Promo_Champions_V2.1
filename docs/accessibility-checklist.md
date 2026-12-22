# ♿ Accessibility Checklist — Promo Champions v2

## Keyboard Navigation

- [ ] All interactive elements have keyboard handlers
- [ ] `div onClick` replaced with `<button>` or has `onKeyDown` + `tabIndex={0}`
- [ ] Tab order is logical (tabIndex only used when necessary)
- [ ] Focus trap in modals/dialogs via FocusTrap component
- [ ] Skip-to-content link present on all pages

## Screen Readers

- [ ] All form inputs have labels (`<label htmlFor>` or `aria-label`)
- [ ] Modals use `role="dialog"` and `aria-modal="true"`
- [ ] Live regions (`aria-live="polite"`) for dynamic content updates
- [ ] Decorative images have `alt=""`
- [ ] Functional images have descriptive `alt` text
- [ ] SVGs have `aria-hidden="true"` when decorative

## Color & Contrast

- [ ] Color is never the only indicator of state (add icons/text)
- [ ] Focus rings visible on all interactive elements
- [ ] Error states include text message (not just red border)
- [ ] Dark mode tested for all components

## Motion

- [ ] `prefers-reduced-motion` respected via `motion-safe:` Tailwind prefix
- [ ] Animations don't auto-play for more than 5 seconds

### O que o `MotionConfig` cobre — e o que não cobre

Esta seção existe porque a linha acima, sozinha, já induziu a um diagnóstico
errado: ela promete que a preferência é respeitada, mas não diz por qual
mecanismo nem até onde ele vai.

`src/App.tsx` envolve as rotas em `<MotionConfig reducedMotion="user">`. Isso
faz o framer-motion suprimir, em todo o app, as animações de **transform e
layout**: `x`, `y`, `scale`, `rotate`, `skew` e animações de layout.

O que ele **não** suprime:

| propriedade                                            | suprimida? |
| ------------------------------------------------------ | ---------- |
| `x`, `y`, `scale`, `rotate`, `skew`, layout            | sim        |
| `opacity`                                              | **não**    |
| `backgroundColor`, `color`, `boxShadow` e demais cores | **não**    |
| `filter` (`blur`, `brightness`)                        | **não**    |

Consequência prática: um `animate={{ opacity: [0, 1] }}` com
`repeat: Infinity` continua piscando para quem pediu menos movimento, por mais
que o `MotionConfig` esteja ligado. Foi o caso das 28 partículas de
`src/components/auth/AuthBackground.tsx`.

Regra para código novo:

- animação só de transform → o `MotionConfig` basta, não precisa de guarda;
- animação de `opacity`, cor ou `filter`, e **toda** animação com
  `repeat: Infinity` → consulte `useReducedMotion()` e troque
  `animate`/`transition`/`initial`/`whileHover` por `undefined` quando a
  preferência estiver ligada. Guardar também o transform é desejável: com
  `animate={undefined}` nenhum laço de animação é criado, enquanto o
  `MotionConfig` apenas deixa de aplicar o valor.

`src/hooks/useReducedMotion.ts` lê a media query já no estado inicial; não
troque por `useState(false)` + `useEffect`, senão o primeiro quadro renderiza
com animação ligada.

## Component Guidelines

### Buttons

```tsx
// ✅ DO: semantic button
<button onClick={handler} className="...">Click</button>

// ❌ DON'T: div with only onClick
<div onClick={handler}>Click</div>
```

### Forms

```tsx
// ✅ DO: labeled input
<label htmlFor="email">Email</label>
<input id="email" type="email" />

// Alternative for icon-only inputs
<input aria-label="Search" type="search" />
```

### Modals

```tsx
<Dialog role="dialog" aria-modal="true" aria-labelledby="dialog-title">
  <h2 id="dialog-title">Title</h2>
</Dialog>
```
