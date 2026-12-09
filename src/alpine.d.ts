import 'react';

declare module 'react' {
  interface HTMLAttributes<T> {
    'x-data'?: string;
    'x-init'?: string;
    'x-on:scroll.window'?: string;
    'x-bind:class'?: string;
  }
}
