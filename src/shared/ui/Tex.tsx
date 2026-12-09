import katex from 'katex';
import { useMemo } from 'react';

interface TexProps {
  tex: string;
  block?: boolean;
}

/** Renders KaTeX; falls back to the raw source if the expression cannot be parsed. */
export function Tex({ tex, block = false }: TexProps) {
  const html = useMemo(
    () => katex.renderToString(tex, { displayMode: block, throwOnError: false, output: 'html' }),
    [tex, block],
  );
  return <span className={block ? 'block overflow-x-auto py-1' : undefined} dangerouslySetInnerHTML={{ __html: html }} />;
}
