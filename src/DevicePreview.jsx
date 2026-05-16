import React, { useMemo, useState } from "react";
import { Monitor, Smartphone, Tablet } from "lucide-react";

const devices = {
  desktop: {
    label: "Desktop",
    icon: Monitor,
    width: 1280,
    height: 800,
  },
  tablet: {
    label: "Tablet",
    icon: Tablet,
    width: 768,
    height: 1024,
  },
  mobile: {
    label: "Mobile",
    icon: Smartphone,
    width: 390,
    height: 844,
  },
};

export default function DevicePreview() {
  const [activeDevice, setActiveDevice] = useState("desktop");
  const device = devices[activeDevice];

  const frameSrc = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    params.set("previewFrame", "1");
    params.set("device", activeDevice);
    return `${window.location.pathname}?${params.toString()}`;
  }, [activeDevice]);

  return (
    <div className="preview-shell">
      <header className="preview-toolbar">
        <div>
          <p className="preview-eyebrow">Pork POS Preview</p>
          <h1>Responsive view</h1>
        </div>

        <div className="preview-device-tabs" role="group" aria-label="Device preview">
          {Object.entries(devices).map(([key, item]) => {
            const Icon = item.icon;
            const isActive = key === activeDevice;

            return (
              <button
                key={key}
                type="button"
                aria-pressed={isActive}
                className={isActive ? "is-active" : ""}
                onClick={() => setActiveDevice(key)}
                title={`${item.label} ${item.width}x${item.height}`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      <main className="preview-stage">
        <section className="preview-frame-wrap" style={{ width: device.width }}>
          <div className="preview-frame-meta">
            <strong>{device.label}</strong>
            <span>
              {device.width} x {device.height}
            </span>
          </div>
          <iframe
            key={activeDevice}
            title={`${device.label} preview`}
            src={frameSrc}
            style={{ width: device.width, height: device.height }}
          />
        </section>
      </main>
    </div>
  );
}
