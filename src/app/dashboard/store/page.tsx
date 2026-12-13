import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { updateStoreAction } from "@/app/actions";
import { pharmacistPhotoSrc } from "@/lib/photo";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  phototype: "Photo must be a JPG, PNG, WEBP or GIF image (SVG is not allowed).",
  photosize: "Photo is too large. Please use an image under 2 MB.",
};

export default async function StoreDetailsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { saved, error } = await searchParams;

  const store = await prisma.store.findUnique({
    where: { id: session.storeId },
    include: {
      pharmacist: {
        select: { name: true, regNumber: true, photoUrl: true, photoMime: true },
      },
    },
  });
  if (!store) redirect("/login");

  const p = store.pharmacist;
  const photoSrc = pharmacistPhotoSrc(store.id, p, store.updatedAt.getTime());

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold">Store details</h1>

      {saved && (
        <p className="rounded-lg bg-emerald-50 px-4 py-2 text-sm text-emerald-700">
          Saved. Your public page is updated.
        </p>
      )}
      {error && ERRORS[error] && (
        <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{ERRORS[error]}</p>
      )}

      <form action={updateStoreAction} className="space-y-5">
        <Section title="Pharmacy">
          <Field label="Store name" name="name" defaultValue={store.name} required />
          <Textarea
            label="Drug licence number(s)"
            name="licenceNumbers"
            defaultValue={store.licenceNumbers}
            placeholder="Form 20B: ... | Form 21B: ..."
          />
          <Field label="Licence holder name" name="licenceHolder" defaultValue={store.licenceHolder} />
          <Textarea label="Premises address" name="address" defaultValue={store.address} />
          <Field label="Phone (optional)" name="phone" defaultValue={store.phone ?? ""} />
        </Section>

        <Section title="Registered pharmacist">
          <Field label="Pharmacist name" name="pharmacistName" defaultValue={p?.name ?? ""} />
          <Field
            label="Registration number"
            name="pharmacistReg"
            defaultValue={p?.regNumber ?? ""}
          />

          <div className="space-y-2">
            <span className="text-sm font-medium">Pharmacist photograph</span>
            <div className="flex items-start gap-4">
              {photoSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photoSrc}
                  alt="Current pharmacist photo"
                  className="h-20 w-20 rounded-lg object-cover ring-1 ring-slate-200"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-400">
                  No photo
                </div>
              )}
              <div className="flex-1 space-y-2">
                <input
                  type="file"
                  name="pharmacistPhotoFile"
                  accept="image/*"
                  className="block w-full text-sm"
                />
                <p className="text-xs text-slate-400">
                  Upload a JPG/PNG under 2 MB. Leave empty to keep the current photo.
                </p>
                {photoSrc && (
                  <label className="flex items-center gap-2 text-xs text-slate-500">
                    <input type="checkbox" name="removePhoto" className="h-4 w-4 rounded border-slate-300" />
                    Remove current photo
                  </label>
                )}
              </div>
            </div>
            <details className="text-xs text-slate-400">
              <summary className="cursor-pointer">Or use an external image URL</summary>
              <input
                name="pharmacistPhotoUrl"
                defaultValue={p?.photoUrl ?? ""}
                placeholder="https://..."
                className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </details>
          </div>
        </Section>

        <Section title="Settings">
          <Checkbox
            label="This is a hospital / in-patient pharmacy (show PTR & PTC columns)"
            name="isHospital"
            defaultChecked={store.isHospital}
          />
          <Checkbox
            label="Publish my public page"
            name="published"
            defaultChecked={store.published}
          />
        </Section>

        <button className="rounded-lg bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-700">
          Save changes
        </button>
      </form>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="rounded-xl border border-slate-200 bg-white p-5">
      <legend className="px-1 text-sm font-semibold text-slate-500">{title}</legend>
      <div className="space-y-4">{children}</div>
    </fieldset>
  );
}

function Field({
  label,
  name,
  defaultValue,
  placeholder,
  required,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <input
        name={name}
        defaultValue={defaultValue}
        placeholder={placeholder}
        required={required}
        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500"
      />
    </label>
  );
}

function Textarea({
  label,
  name,
  defaultValue,
  placeholder,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <textarea
        name={name}
        defaultValue={defaultValue}
        placeholder={placeholder}
        rows={2}
        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500"
      />
    </label>
  );
}

function Checkbox({
  label,
  name,
  defaultChecked,
}: {
  label: string;
  name: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="h-4 w-4 rounded border-slate-300"
      />
      {label}
    </label>
  );
}
