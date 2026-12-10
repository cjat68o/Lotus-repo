export default function Seeds({ seeds }) {
  return (
    <section>
      <h2>AI studio — prompt seeds</h2>
      <ul>
        {seeds.map((s) => (
          <li key={s.id} style={{ marginBottom: 12 }}>
            <strong>{s.title}</strong>
            <br />
            {s.prompt}
          </li>
        ))}
      </ul>
    </section>
  );
}
