interface WorkExperienceItem {
  company: string;
  role: string;
  dates: string;
  description: string;
  link?: string;
}

const workExperience: WorkExperienceItem[] = [
  {
    company: "Garage (YC W24)",
    role: "Founding Engineer",
    dates: "Feb 2025 - Present",
    description: "Currently building the modern emergency vehicle marketplace.",
    link: "https://www.shopgarage.com",
  },
  {
    company: "Frontdoor, Inc.",
    role: "Software Engineer",
    dates: "Jan 2023 - Feb 2025",
    description: "Microservices, Angular, and more React Native!",
    link: "https://www.frontdoorhome.com",
  },
  {
    company: "Perform",
    role: "Founding Software Engineer",
    dates: "Dec 2021 - Oct 2022",
    description:
      "Where I got my feet wet working early stage. Swift -> React -> React Native",
  },
];

export default function WorkExperience() {
  return (
    <div
      id="experience"
      className="flex items-center justify-center px-4 py-12 sm:px-6 sm:py-16 lg:px-8"
    >
      <div className="w-full max-w-2xl">
        <h2
          className="mb-8 text-2xl font-normal tracking-tight transition-colors duration-700 sm:text-3xl"
          style={{ color: "var(--hour-text)" }}
        >
          Experience
        </h2>
        <div className="space-y-8">
          {workExperience.map((item, index) => (
            <div key={index} className="space-y-2">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <h3
                    className="text-base font-medium transition-colors duration-700 sm:text-lg"
                    style={{ color: "var(--hour-text)" }}
                  >
                    {item.link ? (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-sm transition-colors duration-700 hour-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2"
                        style={{ outlineColor: "var(--hour-accent)" }}
                      >
                        {item.company}
                      </a>
                    ) : (
                      item.company
                    )}
                  </h3>
                  <span
                    className="text-sm transition-colors duration-700"
                    style={{ color: "var(--hour-muted)" }}
                  >
                    {item.role}
                  </span>
                </div>
                <span
                  className="shrink-0 text-sm whitespace-nowrap transition-colors duration-700"
                  style={{ color: "var(--hour-muted)" }}
                >
                  {item.dates}
                </span>
              </div>
              <p
                className="max-w-prose text-sm leading-relaxed transition-colors duration-700"
                style={{ color: "var(--hour-muted)" }}
              >
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
