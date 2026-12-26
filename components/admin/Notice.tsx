interface NoticeProps {
  notice?: string;
  error?: string;
  messages?: Record<string, string>;
}

export function Notice({ notice, error, messages = {} }: NoticeProps) {
  return (
    <>
      {error ? (
        <div className="alert alert--error" role="alert">
          {error}
        </div>
      ) : null}
      {notice && messages[notice] ? (
        <div className="alert alert--success" role="status">
          {messages[notice]}
        </div>
      ) : null}
    </>
  );
}
