import type { DetailedHTMLProps, HTMLAttributes } from 'react';

// Thẻ <model-viewer> (web component của @google/model-viewer)
declare module 'react' {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      'model-viewer': DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & { [attr: string]: unknown };
    }
  }
}
