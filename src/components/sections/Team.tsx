import { MdOutlineGroups } from "react-icons/md";
import { getTeam } from "@/lib/content";
import { Section } from "@/components/ui/Section";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { SocialLinks } from "@/components/ui/SocialIcon";
import { brand, brandCycle } from "@/components/ui/colors";

export async function Team() {
  const { title, subtitle, groups } = await getTeam();
  const hasMembers = groups.some((g) => g.members.length > 0);
  let n = 0;

  return (
    <Section id="team" eyebrow="Team" title={title} description={subtitle || undefined}>
      {!hasMembers ? (
        <EmptyState
          icon={<MdOutlineGroups />}
          title="Team reveal coming soon"
          message="Meet the organizers and core team behind the chapter. Profiles will appear here."
          file="src/content/team.json"
          color="yellow"
        />
      ) : (
        <div className="space-y-16">
          {groups
            .filter((g) => g.members.length > 0)
            .map((g) => (
              <div key={g.name}>
                <h3 data-reveal className="mb-8 text-center text-sm font-medium text-ink-soft">{g.name}</h3>
                <ul data-stagger="70" className="flex flex-wrap justify-center gap-x-6 gap-y-12">
                  {g.members.map((m) => {
                    const color = brandCycle[n++ % brandCycle.length];
                    return (
                      <li key={m.id} data-reveal="zoom" className="group flex w-40 flex-col items-center text-center sm:w-48">
                        <div
                          className="rounded-full p-1 transition-shadow duration-300"
                          style={{ background: `linear-gradient(135deg, ${brand[color].hex}, transparent)`, boxShadow: `0 0 0 0 ${brand[color].hex}` }}
                        >
                          <div className="rounded-full bg-bg p-1 transition-transform duration-300 group-hover:scale-105">
                            <Avatar name={m.name} photo={m.photo} color={color} />
                          </div>
                        </div>
                        <p className="mt-4 font-medium">{m.name}</p>
                        <p className="text-sm text-ink-soft">{m.role}</p>
                        {m.socials && m.socials.length > 0 && (
                          <div className="mt-3">
                            <SocialLinks links={m.socials.map((s) => ({ ...s, label: s.label ?? `${m.name} on ${s.platform}` }))} size="sm" />
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
        </div>
      )}
    </Section>
  );
}
