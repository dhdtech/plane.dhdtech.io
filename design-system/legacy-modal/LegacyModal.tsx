/**
 * LegacyModal: compatibility wrapper mapping the legacy modal and alert-modal props onto the shared
 * Dialog. Legacy mapping:
 *   open -> Dialog.open; onClose/onOpenChange -> Dialog.onOpenChange; position -> Dialog.position;
 *   width -> Dialog.width; title -> Dialog.title; content -> Dialog.content;
 *   variant modal -> Dialog default, alert -> Dialog confirm, danger -> Dialog confirm + danger tone;
 *   primaryButtonText -> Dialog.confirmLabel; onSubmit -> Dialog.onConfirm;
 *   dangerIcon/primaryIcon -> the icon slot; submitting -> Dialog.loading (blocks duplicate submit).
 */
import {
  forwardRef,
  useCallback,
  useEffect,
  useState,
  type ComponentPropsWithRef,
  type ReactNode,
} from 'react';
import { OctagonX, TriangleAlert } from 'lucide-react';
import { Dialog, type DialogPosition, type DialogWidth } from '../dialog/Dialog';

export type LegacyModalVariant = 'modal' | 'alert' | 'danger';
export type LegacyModalPosition = DialogPosition;
export type LegacyModalWidth = DialogWidth;

export interface LegacyModalProps extends Omit<ComponentPropsWithRef<'div'>, 'title' | 'content'> {
  /** Legacy open flag. */
  open?: boolean;
  /** Placement of the legacy modal on a wide frame. */
  position?: LegacyModalPosition;
  /** SM-XXXXL width scale. */
  width?: LegacyModalWidth;
  /** The modal title, mapped to the shared Dialog's accessible name. */
  title?: string;
  /** The modal body content. */
  content?: ReactNode;
  /** `modal` is a dialog; `alert` is an alertdialog; `danger` is an alertdialog in the danger tone. */
  variant?: LegacyModalVariant;
  /** The legacy primary button text, mapped to the shared confirm label. */
  primaryButtonText?: string;
  /** The danger icon slot, shown for the danger variant. */
  dangerIcon?: ReactNode;
  /** The primary icon slot, shown for the alert variant. */
  primaryIcon?: ReactNode;
  /** Legacy submitting state: marks the dialog busy and blocks duplicate submit. */
  submitting?: boolean;
  /** The optional control that opens the modal. */
  trigger?: ReactNode;
  /** Fires when the modal opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Legacy close callback, invoked from every close path. */
  onClose?: () => void;
  /** Legacy submit handler, wired to the shared confirm control. */
  onSubmit?: () => void;
}

export const LegacyModal = forwardRef<HTMLDivElement, LegacyModalProps>(function LegacyModal(
  {
    open,
    position = 'center',
    width,
    title,
    content,
    variant = 'modal',
    primaryButtonText,
    dangerIcon,
    primaryIcon,
    submitting = false,
    trigger,
    onOpenChange,
    onClose,
    onSubmit,
    className,
    ...rest
  },
  ref,
) {
  const [inner, setInner] = useState(open === true);
  const isOpen = inner;

  useEffect(() => {
    if (open !== undefined) setInner(open);
  }, [open]);

  const change = useCallback(
    (next: boolean) => {
      setInner(next);
      onOpenChange?.(next);
      if (!next) onClose?.();
    },
    [onOpenChange, onClose],
  );

  const states = [isOpen ? 'open' : 'closed', submitting ? 'submitting' : null].filter(Boolean) as string[];
  const dialogVariant = variant === 'modal' ? 'default' : 'confirm';
  const dialogTone = variant === 'danger' ? 'danger' : 'default';
  const icon =
    variant === 'danger'
      ? (dangerIcon ?? <OctagonX aria-hidden="true" focusable="false" className="size-full" />)
      : variant === 'alert'
        ? (primaryIcon ?? <TriangleAlert aria-hidden="true" focusable="false" className="size-full" />)
        : primaryIcon ?? null;

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="legacy-modal"
      data-part="root"
      data-state={states.join(' ')}
      data-variant={variant}
      className={['contents', className].filter(Boolean).join(' ')}
    >
      <Dialog
        open={isOpen}
        position={position}
        width={width}
        title={title}
        variant={dialogVariant}
        tone={dialogTone}
        loading={submitting}
        trigger={trigger}
        confirmLabel={primaryButtonText}
        onConfirm={onSubmit}
        onOpenChange={change}
        content={
          <div className="flex flex-col gap-3">
            {icon ? (
              <div
                data-ui="legacy-modal"
                data-part="icon"
                data-state={states.join(' ')}
                className="inline-flex size-[var(--icon-size-lg)] items-center justify-center text-text-heading"
              >
                {icon}
              </div>
            ) : null}
            {content}
          </div>
        }
      />
    </div>
  );
});
