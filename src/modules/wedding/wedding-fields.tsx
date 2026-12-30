import styles from "./wedding.module.css";

export type WeddingDraft = {
  brideName: string;
  groomName: string;
  weddingDate: string;
  city: string;
  timeZone: string;
  title?: string;
  description: string;
};

type Field = keyof WeddingDraft;

type Props = {
  section: "details" | "personalize" | "all";
  values: WeddingDraft;
  zones: string[];
  saving: boolean;
  errors: Record<string, string>;
  onChange: (values: WeddingDraft, key: string) => void;
};

export function WeddingFields({ section, values, zones, saving, errors, onChange }: Props) {
  const suggested = values.brideName.trim() + " & " + values.groomName.trim();
  const title = values.title ?? suggested;

  function field(name: Field, label: string, placeholder = "", optional = false) {
    const key = name === "city" ? "location.city" : name;
    const error = errors[key];
    const control = {
      id: name, name, required: !optional, disabled: saving,
      value: name === "title" ? title : values[name],
      "aria-invalid": Boolean(error),
      "aria-describedby": error ? name + "-error" : undefined,
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        onChange({ ...values, [name]: event.target.value }, key);
      },
    };
    return (
      <div className={styles.field}>
        <label htmlFor={name}>{label}{optional && <span> (optional)</span>}</label>
        {name === "description" ? (
          <textarea {...control} maxLength={1000} rows={section === "all" ? 3 : 4} placeholder={placeholder} />
        ) : name === "timeZone" ? (
          <select {...control}>
            {!zones.includes(values.timeZone) && <option value={values.timeZone}>{values.timeZone}</option>}
            {zones.map((zone) => <option key={zone} value={zone}>
              {zone === "Asia/Kolkata" ? "India (Asia/Kolkata)" : zone.replaceAll("_", " ")}
            </option>)}
          </select>
        ) : (
          <input {...control} type={name === "weddingDate" ? "date" : "text"}
            placeholder={placeholder} maxLength={name === "title" ? 250 : 120} />
        )}
        {error && <p id={name + "-error"} className="text-sm text-red-800">{error}</p>}
      </div>
    );
  }
  return (
    <>
      {section !== "personalize" && (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            {field("brideName", "Bride’s name", "Enter name")}
            {field("groomName", "Groom’s name", "Enter name")}
          </div>
          <div className={section === "all" ? "grid gap-5 sm:grid-cols-2" : "contents"}>
            {field("weddingDate", "Wedding date")}
            {section === "all" && field("timeZone", "Wedding time zone")}
          </div>
          {field("city", "Wedding city or location", "e.g. Hyderabad, Telangana")}
          {section !== "all" && field("timeZone", "Wedding time zone")}
        </>
      )}
      {section !== "details" && (
        <>
          {field("title", "Wedding title", suggested, true)}
          {field("description", "Description", "A few words about your celebration…", true)}
        </>
      )}
    </>
  );
}
