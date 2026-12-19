function PageHeader({ title, subtitle, badge = null, actions = null }) {
  return (
    <div className="page-header">
      <div>
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <h1 className="page-header-title">{title}</h1>
          {badge}
        </div>
        {subtitle && <p className="page-header-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="d-flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export default PageHeader;
