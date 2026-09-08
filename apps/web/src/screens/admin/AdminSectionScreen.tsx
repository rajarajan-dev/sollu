interface AdminSectionScreenProps {
  title: string
  description: string
}

export function AdminSectionScreen({ title, description }: AdminSectionScreenProps) {
  return (
    <section className="mx-auto max-w-6xl">
      <div className="border-b border-slate-200 pb-5">
        <p className="text-sm font-medium text-blue-600">Admin Portal</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">{title}</h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">{description}</p>
      </div>
      <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
        This section is ready for its content.
      </div>
    </section>
  )
}
