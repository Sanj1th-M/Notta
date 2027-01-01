import { useState, useEffect, useRef } from "react";

export default function InlineInput({ defaultValue = "", onConfirm, onCancel, placeholder }) {
  const [val, setVal] = useState(defaultValue);
  const ref = useRef(null);

  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);

  return (
    <input
      ref={ref}
      value={val}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => setVal(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && val.trim()) onConfirm(val.trim());
        if (e.key === "Escape") onCancel();
      }}
      onBlur={() => {
        if (val.trim()) onConfirm(val.trim());
        else onCancel();
      }}
      placeholder={placeholder}
      maxLength={200}
      className="inline-input"
    />
  );
}
