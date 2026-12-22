/**
 * A core declares its control's attributes in DOM spelling — `inputmode`, `enterkeyhint`, `readonly` —
 * because that is what the contract and the generated specs talk about. React wants its own spelling,
 * and it does not translate: handed `inputmode`, it logs `Invalid DOM property` and drops the attribute.
 *
 * The conversion lived as a local `dom()` in nine components, each with its own copy of this table, and
 * they had drifted — one mapped `readonly` alone, another three keys, the rest a dozen. Every key a copy
 * omitted was an attribute silently missing from the DOM, which is how `inputmode="decimal"` never
 * reached a field that declares itself phone-first. One table, one place: a core may add an attribute
 * without any component having to remember it.
 */

/** DOM attribute spelling -> the prop name React accepts. The irregulars plus the compound words. */
const ATTR: Record<string, string> = {
  'accept-charset': 'acceptCharset',
  accesskey: 'accessKey',
  allowfullscreen: 'allowFullScreen',
  autocomplete: 'autoComplete',
  autocapitalize: 'autoCapitalize',
  autofocus: 'autoFocus',
  autoplay: 'autoPlay',
  cellpadding: 'cellPadding',
  cellspacing: 'cellSpacing',
  charset: 'charSet',
  class: 'className',
  colspan: 'colSpan',
  contenteditable: 'contentEditable',
  crossorigin: 'crossOrigin',
  datetime: 'dateTime',
  dirname: 'dirName',
  enctype: 'encType',
  enterkeyhint: 'enterKeyHint',
  for: 'htmlFor',
  formaction: 'formAction',
  formenctype: 'formEncType',
  formmethod: 'formMethod',
  formnovalidate: 'formNoValidate',
  formtarget: 'formTarget',
  frameborder: 'frameBorder',
  hreflang: 'hrefLang',
  'http-equiv': 'httpEquiv',
  inputmode: 'inputMode',
  keyparams: 'keyParams',
  keytype: 'keyType',
  marginheight: 'marginHeight',
  marginwidth: 'marginWidth',
  maxlength: 'maxLength',
  minlength: 'minLength',
  nomodule: 'noModule',
  novalidate: 'noValidate',
  playsinline: 'playsInline',
  readonly: 'readOnly',
  referrerpolicy: 'referrerPolicy',
  rowspan: 'rowSpan',
  spellcheck: 'spellCheck',
  srcset: 'srcSet',
  srcdoc: 'srcDoc',
  srclang: 'srcLang',
  tabindex: 'tabIndex',
  usemap: 'useMap',
};

/** React prop name -> the DOM attribute a callable prop is named after. */
const EVENT: Record<string, string> = {
  onclick: 'onClick',
  onchange: 'onChange',
  oninput: 'onInput',
  onblur: 'onBlur',
  onfocus: 'onFocus',
  onkeydown: 'onKeyDown',
  onkeyup: 'onKeyUp',
  onkeypress: 'onKeyPress',
  onsubmit: 'onSubmit',
  onreset: 'onReset',
  onscroll: 'onScroll',
  onselect: 'onSelect',
  ondblclick: 'onDoubleClick',
  oncontextmenu: 'onContextMenu',
  onpointerdown: 'onPointerDown',
  onpointerup: 'onPointerUp',
  onpointermove: 'onPointerMove',
  onpointerenter: 'onPointerEnter',
  onpointerleave: 'onPointerLeave',
  onpointercancel: 'onPointerCancel',
  onmouseenter: 'onMouseEnter',
  onmouseleave: 'onMouseLeave',
  onmousedown: 'onMouseDown',
  onmouseup: 'onMouseUp',
  onmousemove: 'onMouseMove',
  onmouseover: 'onMouseOver',
  onmouseout: 'onMouseOut',
  ontouchstart: 'onTouchStart',
  ontouchend: 'onTouchEnd',
  ontouchmove: 'onTouchMove',
  ontouchcancel: 'onTouchCancel',
  onanimationend: 'onAnimationEnd',
  onanimationstart: 'onAnimationStart',
  ontransitionend: 'onTransitionEnd',
  oninvalid: 'onInvalid',
  onwheel: 'onWheel',
  ondrop: 'onDrop',
  ondragover: 'onDragOver',
  ondragstart: 'onDragStart',
  ondragend: 'onDragEnd',
};

/**
 * The attributes a core writes the way the DOM writes a boolean: `readonly: ''` when present, `undefined`
 * when not. React reads `readOnly=""` as falsy, so the attribute silently never arrives — which is what
 * the currency field's own two plays caught. Presence becomes `true`; absence stays `undefined`.
 *
 * Narrow on purpose. `disabled`, `checked` and `hidden` are already emitted the React way
 * (`cond ? true : undefined`) throughout the cores, and coercing THOSE would turn a real `false` — an
 * operand that is not disabled — into `true`.
 */
const PRESENCE = new Set(['readonly']);

/**
 * One attribute as a React prop: the renamed key, and a DOM boolean resolved to React's.
 * @param key - Attribute name to map.
 * @param value - Attribute value to normalize.
 * @returns Tuple of React prop name and normalized value.
 */
export function reactAttr(key: string, value: unknown): [string, unknown] {
  const name = ATTR[key] ?? EVENT[key] ?? key;
  if (!PRESENCE.has(key)) return [name, value];
  return [name, value === undefined || value === false || value === 'false' ? undefined : true];
}

/**
 * A core's attribute bag as React props. `aria-*` and `data-*` carry a hyphen and are React's own
 * spelling already — they pass through untouched, which is also why they are not in the table.
 * @param attrs - Attribute bag to map.
 * @returns React props keyed by mapped prop name.
 */
export function toReactAttrs(attrs: Record<string, unknown> | undefined): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs ?? {})) {
    const [name, resolved] = reactAttr(key, value);
    out[name] = resolved;
  }
  return out;
}
