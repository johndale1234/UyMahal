export default function AdminPageHeader({ title, description }) {
  return (
    <section className="section-heading">
      <div><p className="eyebrow">ADMIN WORKSPACE</p><h1>{title}</h1><p>{description}</p></div>
    </section>
  );
}
