export function PermissionSummary({ can, cannot }: { can: string[]; cannot: string[] }) {
  return (
    <>
      <div className="permission-block permission-block-can" style={{ marginBottom: 14 }}>
        <div className="permission-block-title permission-block-title-can">This agent can</div>
        {can.map((item) => (
          <div key={item} className="permission-item">
            <span className="perm-check">✓</span>
            <span>{item}</span>
          </div>
        ))}
      </div>

      <div className="permission-block permission-block-cannot" style={{ marginBottom: 14 }}>
        <div className="permission-block-title permission-block-title-cannot">This agent cannot</div>
        {cannot.map((item) => (
          <div key={item} className="permission-item">
            <span className="perm-cross">✕</span>
            <span>{item}</span>
          </div>
        ))}
      </div>
    </>
  );
}
