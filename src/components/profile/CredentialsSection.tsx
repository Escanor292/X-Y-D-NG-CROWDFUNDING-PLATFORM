import Link from "next/link";

const KIND_LABEL: Record<string, string> = {
  DEGREE: "Credential",
  CERTIFICATE: "Certificate",
  BUSINESS_LICENSE: "Business license",
  TAX_REGISTRATION: "Tax registration",
};

const SUBJECT_LABEL: Record<string, string> = {
  INDIVIDUAL: "Individual",
  ORGANIZATION: "Business",
};

export type PublicCredential = {
  id: string;
  subjectType: string;
  kind: string;
  title: string;
  issuer: string;
  issuedAt: Date | string | null;
  credentialCode: string | null;
  fileUrl: string;
};

export default function CredentialsSection({
  items,
  isOwnProfile,
}: {
  items: PublicCredential[];
  isOwnProfile: boolean;
}) {
  if (!items.length && !isOwnProfile) return null;
  return (
    <section className="rounded-4xl border border-dblue/10 bg-white p-6 shadow-sm md:p-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.2em] text-pgreen">Cross-checked</p>
          <h2 className="font-display text-3xl font-black text-dblue">Degrees and certificates</h2>
        </div>
        {isOwnProfile && (
          <Link href="/dashboard/bang-cap" className="rounded-2xl bg-gradient-to-r from-pgreen to-fgreen px-4 py-2 text-sm font-bold text-white">
            Add a credential
          </Link>
        )}
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-gray-500">No items approved yet.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <article key={item.id} className="rounded-3xl bg-cream p-5">
              <p className="text-xs font-black uppercase tracking-wider text-pgreen">
                {SUBJECT_LABEL[item.subjectType] || item.subjectType} · {KIND_LABEL[item.kind] || item.kind}
              </p>
              <h3 className="mt-2 font-display text-xl font-bold text-dblue">{item.title}</h3>
              <p className="mt-1 text-sm text-gray-600">{item.issuer}</p>
              <p className="mt-2 text-xs text-gray-500">
                {item.issuedAt ? new Date(item.issuedAt).toLocaleDateString("vi-VN") : "No issue date"}
                {item.credentialCode ? ` · ${item.credentialCode}` : ""}
              </p>
              <a href={item.fileUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex text-sm font-bold text-pgreen">
                View the comparison
              </a>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
