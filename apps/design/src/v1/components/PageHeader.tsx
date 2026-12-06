import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  lead: string;
  actions?: ReactNode;
  meta?: ReactNode;
}

export function PageHeader({ title, lead, actions, meta }: PageHeaderProps) {
  return (
    <header className="bl-page-head">
      <div className="bl-page-head__copy">
        <h1>{title}</h1>
        <p>{lead}</p>
      </div>
      {actions && <div className="bl-page-head__actions">{actions}</div>}
      {meta && <div className="bl-page-head__meta">{meta}</div>}
    </header>
  );
}
