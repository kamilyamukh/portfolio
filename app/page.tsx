import type { ReactNode } from "react";
import NeuHarmony from "@/demos/neuharmony";
import Recount from "@/demos/recount";
import Reko from "@/demos/reko";
import FabStory from "@/demos/fabstory";
import Buddys from "@/demos/buddys";
import Dss from "@/demos/dss";
import Pilot from "@/demos/pilot";
import Naming from "@/demos/naming";
import Opera from "@/demos/opera";
import Singing from "@/demos/singing";
import Switching from "@/demos/switching";
import arrowIcon from "@iconify-icons/hugeicons/arrow-up-right-01";
import nowIcon from "@iconify-icons/hugeicons/work";
import builtIcon from "@iconify-icons/hugeicons/hammer";
import researchIcon from "@iconify-icons/hugeicons/book-open-01";
import alsoIcon from "@iconify-icons/hugeicons/idea-01";
import hiIcon from "@iconify-icons/hugeicons/mail-01";
import type { IconifyIcon } from "@iconify/react/offline";
import { Mark } from "./extras/mark";
import AlmatyClock from "./extras/almaty-clock";
import NameToggle from "./extras/name";
import CopyEmail from "./extras/copy-email";
import Piano from "./extras/piano";
import Retro from "./extras/retro";
import Whispers from "./extras/whispers";
import { Line, Row, Rows } from "./extras/rows";
import cursorIcon from "@iconify-icons/hugeicons/cursor-pointer-01";

const EMAIL = "mukhcamille@gmail.com";
const LINKEDIN = "https://www.linkedin.com/in/kamilya-mukh-124429330";

const LINK =
  "underline decoration-ink/25 decoration-1 underline-offset-[3px] transition-colors hover:decoration-ink";

function A({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      className={LINK}
    >
      {children}
      {href.startsWith("http") && <Mark icon={arrowIcon} size={11} className="ml-0.5 align-[-1px] text-muted" />}
    </a>
  );
}

// A logo from public/logos: gray and small, on its own quiet line above the
// sentence that names the place.
function Logo({ file, alt, h = 15 }: { file: string; alt: string; h?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/logos/${file}.svg`} alt={alt} height={h} className="logo block w-auto" style={{ height: h }} />
  );
}

function Section({ id, title, icon, children }: { id: string; title: string; icon: IconifyIcon; children: ReactNode }) {
  return (
    <section id={id} className="mt-8 scroll-mt-8">
      <h2 className="group flex items-center gap-1.5 text-muted">
        <Mark icon={icon} size={14} className="transition-transform duration-300 group-hover:-rotate-12 motion-reduce:transition-none" />
        {title}
      </h2>
      {children}
    </section>
  );
}

const Name = ({ children }: { children: ReactNode }) => <span className="font-medium">{children}</span>;

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-[632px] px-4 pt-12 pb-16 sm:pt-16">
      <header className="flex items-start justify-between">
        <div>
          <h1 className="font-medium">
            <NameToggle />
          </h1>
          <p className="text-muted">
            Almaty, Kazakhstan
            <AlmatyClock />
          </p>
        </div>
        <a href="#hi" className="text-muted transition-colors hover:text-ink">
          Say hi
        </a>
      </header>

      <p className="mt-6">
        Hi, I&rsquo;m Kamilya. I play piano and keep ending up where music, the mind and AI meet. I&rsquo;m on a gap
        year and plan to study cognitive science, CS and AI from fall 2027.
      </p>
      <p className="mt-2 flex items-center gap-1.5 text-[13px] text-muted">
        <Mark icon={cursorIcon} size={13} />
        <span>
          <span className="pointer-coarse:hidden">Click</span>
          <span className="hidden pointer-coarse:inline">Tap</span> a line to open it. My name too.
        </span>
      </p>

      <Rows>
        <Section id="now" title="Working on now" icon={nowIcon}>
          <ul className="mt-1">
            <Row
              cue
              title="Naming game"
              tagline="do AI agents agree on words the way people do, with Penn"
              figure={<Naming />}
              label="Twenty-four players on a ring trade made-up names round by round until all say ROKA; one player&rsquo;s memory fills past the 8-of-12 threshold."
            >
              With Charles Yang at the University of Pennsylvania, I test whether groups of AI agents settle on a shared
              name the way people do in his naming game, next to the threshold rule from his paper in <em>PNAS</em>. We
              wrote the simulator and ran it on rented GPUs and cloud AI; groups of 24 Qwen 14B agents agreed on a name in
              29 of 30 games, in 14.4 rounds on average. A joint preprint is in preparation.
            </Row>
            <Row
              title="Kazakh DSS"
              tagline="a grammar measure for children, with Carnegie Mellon"
              logo={<Logo file="cmu" alt="Carnegie Mellon University" h={13} />}
              figure={<Dss />}
              label="Two child utterances in the CHILDES style, each with its verb found, glossed and tagged as a main verb."
            >
              A Kazakh version of Developmental Sentence Scoring, a measure of children&rsquo;s grammar from language
              samples, with Brian MacWhinney at Carnegie Mellon, on the Balausa Kazakh corpus in{" "}
              <A href="https://childes.talkbank.org/">CHILDES</A>. I wrote the Kazakh grammar rules: 16 verb rules that
              score 813 verbs from 8 children, and our scorer agrees with CLAN&rsquo;s own program on 744 of 745
              utterances. I also hand-checked 300 words from an automatic Kazakh tagger to show where it fails.
            </Row>
            <Row
              title="AI opera guide"
              tagline="a study of curiosity, with Stanford"
              logo={<Logo file="stanford" alt="Stanford University" h={14} />}
              figure={<Opera />}
              label="An Aida clip beside a chat with the AI opera guide: a question, the answer, the turn logged, then a curiosity rating from 1 to 7."
            >
              With Daniel Rubin at Stanford&rsquo;s AI in Performing Arts Lab, I am designing an online study of whether
              an AI opera guide makes people who never go to the opera curious about it: 7 openly licensed clips, a
              13-question music background survey, random group assignment and a log of every chat turn, covered by 73
              tests.
            </Row>
            <Row
              title="Singing to children"
              tagline="how often parents sing, with Harvard"
              figure={<Singing />}
              label="Caregiver lines of a CHILDES transcript with their singing codes marked; 23 of 24 corpora light up and the count rolls to 6,918 of 2,235,176."
            >
              For Meredith Rowe at the Harvard Graduate School of Education, I counted singing in what caregivers say to
              young children across 24 <A href="https://childes.talkbank.org/">CHILDES</A> corpora: 23 of them mark
              singing, and 6,918 of 2,235,176 caregiver lines are sung.
            </Row>
            <Row
              title="Ranked-choice elections"
              tagline="ballots as open data, with Stanford"
              logo={<Logo file="stanford" alt="Stanford University" h={14} />}
              figure={<Recount />}
              label="A table of the 22 Minneapolis 2021 ranked-choice contests: each recount lines up with the certified result."
            >
              Ranked-choice elections as open data for the{" "}
              <A href="https://itemresponsewarehouse.org/">Item Response Warehouse</A> at Stanford, co-led with Ben
              Domingue. We rebuilt 151 contests ballot by ballot, 88 in Minneapolis (2009 to 2023) and 63 in Alaska, with
              20+ contributions merged. Two independent recounts match the certified result exactly in 85 of 88
              Minneapolis contests, and I wrote the counting rules that took the archive&rsquo;s documented tables from
              515 to 942.
            </Row>
            <Row
              title="Strategy switching"
              tagline="AI agents, at Indiana University"
              figure={<Switching />}
              label="Four conditions of the switching experiment as rows of raise-or-lower choices with switch counts; the run restarts and completes, with a preprint in preparation."
            >
              I am a research affiliate in Robert Goldstone&rsquo;s lab at Indiana University Bloomington, October 2026 to
              October 2027. We ran strategy-switching experiments with AI agents (Llama 3.3 70B) as long cloud jobs that
              restart themselves and stop at a set budget. The work is in progress, and a preprint is in preparation.
            </Row>
            <Line>Something new, in stealth.</Line>
          </ul>
        </Section>

        <Section id="built" title="Things I&rsquo;ve built" icon={builtIcon}>
          <ul className="mt-1">
            <Row
              title="Reko"
              tagline="AI bookkeeping for Kazakhstan, acquired by lig.ai"
              figure={<Reko />}
              label="Reko: a bank payment is matched to the invoice behind it, then the e-invoice is filed in one click."
            >
              <A href="https://tryreko.cc">
                <Name>Reko</Name>
              </A>{" "}
              reads bank statements and invoices in any format, matches each payment to the document behind it and
              files Kazakhstan&rsquo;s e-invoices in one click. I was CEO. It won the $10,000 Grand Prize (1st place) at
              the AlemPlus AI Hackathon 2026 against 100+ teams, signed its first paying client right after and was
              later acquired by lig.ai.
            </Row>
            <Row
              title="NeuHarmony"
              tagline="music plans for autistic children, on a piano method I designed"
              figure={<NeuHarmony />}
              label="NeuHarmony: a short melody written as colored notes, played on a piano whose keys carry the same colors."
            >
              <Name>NeuHarmony</Name> gives autistic children music-based development plans, built on a color-coded
              piano method I designed. We partnered with centers for children with disabilities, it won Technovation&rsquo;s
              EmpowerED International Excellence Award ($1,500) as the top team out of 3,200+ globally, and I talked
              about it at TEDxAlmaty.
            </Row>
            <Row
              title="FabStory AI"
              tagline="3D GenAI for medtech, in NVIDIA Inception and Google for Startups"
              figure={<FabStory />}
              label="A face drawn as a mesh of landmark points, scanned, with a symmetry axis, proportion lines and a readout."
            >
              <Name>FabStory AI</Name> is a 3D GenAI medtech startup selected for NVIDIA Inception and Google for
              Startups. As a co-founder I built its AI face analysis tool, which earned $3,000 in revenue and had 500+
              scans validated with medical experts. We were regional finalists (top 6 of 164+) at TechCrunch Road to
              Battlefield, Central Asia.
            </Row>
            <Row
              title="Buddy&rsquo;s Music Club"
              tagline="weekly piano for neurodivergent kids"
              figure={<Buddys />}
              label="A week of four sessions, one per center. A volunteer joins the session that needs one more and it turns Ready."
            >
              <Name>Buddy&rsquo;s Music Club</Name> runs weekly piano sessions for neurodivergent kids at four social
              centers, with 40+ volunteers.
            </Row>
          </ul>
        </Section>

        <Section id="research" title="Research" icon={researchIcon}>
          <ul className="mt-1">
            <Row
              title="Color-coded piano method"
              tagline="a pilot with five children, published in Curieux"
              figure={<Pilot />}
              label="A page from the journal Curieux and a study card reading Pilot, n = 5, with five participant marks appearing."
            >
              As lead researcher, with Columbia University, I tested my color-coded piano method in a pilot with five
              children and published the paper in <em>Curieux</em>: the role of music therapy in improving the fine motor
              skills of neurodivergent children. I built it for autistic kids, but it worked best for kids with
              motor-coordination difficulties. It didn&rsquo;t carry over to other autistic kids with a similar profile.
            </Row>
            <Line>John Locke Institute Essay Competition, Psychology 2025: Highly Commended.</Line>
          </ul>
        </Section>

        <Section id="also" title="Also" icon={alsoIcon}>
          <ul className="mt-1">
            <Row title="Investly Hub" tagline="a startup hub built by high schoolers, bringing girls into tech">
              <p>
                As CGO of Investly Hub, Central Asia&rsquo;s first student-led venture hub, I built its growth
                infrastructure, raised $113,000 in cash and secured $2.5M in Google Cloud credits for student-led
                startups. My part of it is getting more girls into STEM and tech: a hub made by high schoolers, for the
                next ones.
              </p>
            </Row>
            <Row title="Work and skills" tagline="Command Center, 13+ years of piano">
              <p>
                Growth at Command Center and an accessibility roadmap for the Almaty Museum of Arts. 13+ years of piano
                and 15+ of my own pieces.
              </p>
              <p className="mt-3 text-muted">Python · R · statistics · study design · literature reviews</p>
              <p className="text-muted">Kazakh · Russian · English · Mandarin (learning)</p>
            </Row>
          </ul>
        </Section>
      </Rows>

      <Section id="hi" title="Say hi" icon={hiIcon}>
        <p className="mt-1.5">If you work on language, music or cognition and could use a hand, write to me.</p>
        <p className="mt-2 flex flex-wrap gap-x-5">
          <CopyEmail email={EMAIL} className={LINK} />
          <A href={LINKEDIN}>LinkedIn</A>
        </p>
      </Section>

      {/* A keyboard hint: no use on a touch screen. */}
      <p className="mt-8 text-[13px] text-muted pointer-coarse:hidden">Keys A to J play. Press ? for more.</p>
      <Piano />
      <Retro />
      <Whispers />
    </main>
  );
}
