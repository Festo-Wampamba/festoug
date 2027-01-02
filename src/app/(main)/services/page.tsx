import { ServiceIconDefinitions, ServiceIcon as Glyph } from "@/components/marketing/service-icons";
import type { Metadata } from "next";
import Link from "next/link";
import {
  CheckCircledIcon,
  CodeIcon,
  DesktopIcon,
  GearIcon,
  GlobeIcon,
  MagnifyingGlassIcon,
  Share1Icon,
} from "@radix-ui/react-icons";
import { MaintenanceCards } from "@/components/marketing/maintenance-cards";
import { ServiceWorkflow } from "@/components/marketing/service-workflow";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Services & Expertise | FestoUG",
  description: "Web development, server administration, network engineering, and ongoing technical support.",
};

type ServiceIcon = typeof CodeIcon;

const PROCESS_STEPS = [
  {
    number: "01",
    title: "Scope",
    description: "Clarify the goal, current constraints, and the outcome that matters before recommending work.",
    icon: MagnifyingGlassIcon,
  },
  {
    number: "02",
    title: "Implement",
    description: "Build and configure the agreed solution, with progress updates and documented technical decisions.",
    icon: CodeIcon,
  },
  {
    number: "03",
    title: "Validate & hand over",
    description: "Test the result, review what changed, and leave you with practical next steps for running it well.",
    icon: CheckCircledIcon,
  },
];

type ServiceArea = {
  name: string;
  summary: string;
  outcome: string;
  nextStep: string;
  deliverables: string[];
  tools: string;
  Icon: ServiceIcon;
};

// Keep the service detail inventory in one place so the CMS-facing copy remains
// easy to review while the page presents each workstream as a focused brief.
const SERVICE_AREAS: ServiceArea[] = [
  {
    name: "Web applications",
    summary: "Websites, online stores and tools for your team.",
    outcome: "A responsive, conversion-ready experience that your team can update and customers can trust.",
    nextStep: "Bring your current site, a brief, or the workflow you want to improve.",
    deliverables: [
      "Responsive websites and web apps",
      "CMS and e-commerce integration",
      "SEO-ready builds",
    ],
    tools: "Next.js · React · TypeScript",
    Icon: GlobeIcon,
  },
  {
    name: "Backend & APIs",
    summary: "Connect your app to data, payments and other services.",
    outcome: "A dependable application core with clear data flows, integrations, and secure transactions.",
    nextStep: "Share the systems that need to connect and the decisions your product needs to support.",
    deliverables: [
      "REST APIs and integrations",
      "PostgreSQL data models",
      "Authentication and payment flows",
    ],
    tools: "Node.js · PostgreSQL · Drizzle ORM",
    Icon: CodeIcon,
  },
  {
    name: "Linux & web servers",
    summary: "Set up hosting, backups and monitoring for your site.",
    outcome: "A safer, observable production environment with backups and a clear recovery path.",
    nextStep: "Describe the current host, the application it runs, and where reliability is getting in the way.",
    deliverables: [
      "Linux server setup and hardening",
      "Nginx, Apache, or cPanel configuration",
      "SSL, backups, and uptime monitoring",
    ],
    tools: "Linux · Nginx · Apache · cPanel",
    Icon: DesktopIcon,
  },
  {
    name: "Networking",
    summary: "Connect your team’s devices and troubleshoot network issues.",
    outcome: "Stable, diagnosable connectivity with access rules people can understand and maintain.",
    nextStep: "Map the people, devices, and services that need to communicate, including any known pain points.",
    deliverables: [
      "Network design and configuration",
      "Firewall and VPN setup",
      "LAN/WAN, DNS, and IP troubleshooting",
    ],
    tools: "Firewalls · VPNs · DNS · IP addressing",
    Icon: Share1Icon,
  },
  {
    name: "IT infrastructure & deployment",
    summary: "Automate releases and keep environments consistent.",
    outcome: "Repeatable releases and infrastructure that are easier to review, recover, and hand over.",
    nextStep: "Bring the current release path, the environments involved, and the change you need to ship safely.",
    deliverables: [
      "Cloud and infrastructure planning",
      "Docker and CI/CD workflows",
      "Release checks and operational documentation",
    ],
    tools: "Docker · Vercel · CI/CD",
    Icon: GearIcon,
  },
  {
    name: "Technical SEO & performance",
    summary: "Speed up your pages and help search engines find them.",
    outcome: "A faster, more discoverable site with a technical baseline you can keep improving.",
    nextStep: "Share the page or journey that matters most and the evidence you already have about its performance.",
    deliverables: [
      "SEO-ready page structure",
      "Performance profiling and optimisation",
      "Metadata and delivery review",
    ],
    tools: "Technical SEO · Web performance",
    Icon: MagnifyingGlassIcon,
  },
];

export default function ServicesPage() {
  return (
    <div className={styles.page}>
      <ServiceIconDefinitions />
      <section className={styles.hero} aria-labelledby="services-intro">
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>Independent software engineer · Kampala</p>
          <h1 id="services-intro" className={styles.heroTitle}>
            Services &amp; <em>expertise</em>.
          </h1>
          <p className={styles.heroLead}>
            I build web applications, connect business systems and keep servers running.
          </p>
          <div className={styles.heroActions}>
            <Link prefetch={false} href="/get-started" className={styles.primaryAction}>
              Discuss your project
              <Glyph name="arrow" />
            </Link>
            <Link prefetch={false} href="/portfolio" className={styles.secondaryAction}>
              See selected work
              <Glyph name="arrow" />
            </Link>
          </div>
        </div>

        <aside className={styles.heroWorkflow} aria-label="Delivery workflow">
          <ServiceWorkflow />
        </aside>
      </section>

      <section aria-labelledby="work-heading" className={styles.servicesSection}>
        <div className={styles.sectionHeader}>
          <p className={styles.eyebrow}>01 · Focus areas</p>
          <h2 id="work-heading" className={styles.sectionTitle}>What I can help with</h2>
          <p className={styles.sectionLead}>
            Choose a service to see what’s included and how to get started.
          </p>
        </div>

        <div className={styles.serviceList}>
          {SERVICE_AREAS.map(({ name, summary, outcome, nextStep, deliverables, tools, Icon }, index) => (
            <details key={name} className={styles.serviceCard}>
              <summary className={styles.serviceSummary}>
                <span className={styles.serviceIndex} aria-hidden>{String(index + 1).padStart(2, "0")}</span>
                <span className={styles.serviceIcon} aria-hidden>
                  <Icon />
                </span>
                <span className={styles.serviceSummaryCopy}>
                  <span className={styles.serviceName}>{name}</span>
                  <span className={styles.serviceTeaser}>{summary}</span>
                </span>
                <span className={styles.serviceAction} aria-hidden>
                  <span>Details</span>
                  <Glyph name="arrow" />
                </span>
              </summary>

              <div className={styles.serviceBody}>
                <div className={styles.outcomeColumn}>
                  <p className={styles.detailLabel}>Outcome</p>
                  <p className={styles.outcome}>{outcome}</p>
                  <p className={styles.detailLabel}>Next step</p>
                  <p className={styles.nextStep}>{nextStep}</p>
                </div>

                <div className={styles.scopeColumn}>
                  <p className={styles.detailLabel}>Included scope</p>
                  <ul className={styles.deliverables}>
                    {deliverables.map((deliverable) => (
                      <li key={deliverable}>
                        <Glyph name="check" />
                        <span>{deliverable}</span>
                      </li>
                    ))}
                  </ul>
                  <p className={styles.tools}>
                    <span>Relevant tools</span> {tools}
                  </p>
                </div>

                <div className={styles.serviceFooter}>
                  <Link prefetch={false} href="/get-started" className={styles.serviceCta}>
                    Discuss this area
                    <Glyph name="arrow" />
                  </Link>
                </div>
              </div>
            </details>
          ))}
        </div>
      </section>

      <section aria-labelledby="process-heading" className={styles.processSection}>
        <div className={styles.sectionHeader}>
          <p className={styles.eyebrow}>02 · Working together</p>
          <h2 id="process-heading" className={styles.sectionTitle}>How we’ll work together</h2>
          <p className={styles.sectionLead}>
            Every engagement starts with context and ends with a result you can understand, use, and maintain.
          </p>
        </div>
        <ol className={styles.processList}>
          {PROCESS_STEPS.map(({ number, title, description, icon: Icon }) => (
            <li key={number} className={styles.processItem}>
              <span className={styles.processNumber}>{number}</span>
              <span className={styles.processIcon} aria-hidden><Icon /></span>
              <div>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="support-heading" className={styles.supportSection}>
        <div className={styles.sectionHeader}>
          <p className={styles.eyebrow}>03 · Ongoing support</p>
          <h2 id="support-heading" className={styles.sectionTitle}>Maintenance &amp; support</h2>
          <p className={styles.sectionLead}>
            Support arrangements are scoped around your application, infrastructure, release schedule, and response requirements.
          </p>
        </div>

        <MaintenanceCards />
      </section>
    </div>
  );
}
