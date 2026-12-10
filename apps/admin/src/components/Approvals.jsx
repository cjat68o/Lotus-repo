export default function Approvals({ approvals, onDecide }) {
  return (
    <section>
      <h2>Approvals</h2>
      <ul>
        {approvals.map((a) => (
          <li key={a.id} style={{ marginBottom: 12 }}>
            <strong>{a.title}</strong> — {a.status}
            <br />
            {a.detail}
            {a.status === 'pending' && (
              <div>
                <button onClick={() => onDecide(a.id, 'approved')}>Approve</button>{' '}
                <button onClick={() => onDecide(a.id, 'rejected')}>Reject</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
