import React from 'react';
import { CAN, FLOW, FRAME, MODULES, SLOTS, SiteLayout, StageName } from './formations';
import { DEMOS } from './clinic';
import { BLOCKS, GATES, MEET, PHONE, PLANS, STOPS, USERS } from './stories';

export const SITES = ['Company site', 'Online store', 'Web app'] as const;
const FLOW_IN = ['Meta Ads', 'LinkedIn', 'Website form', 'WhatsApp'];
const FLOW_OUT = ['Reply sent', 'Call booked', 'You approve'];

const pct = (n: number) => `${(n * 100).toFixed(2)}%`;

/** Words that stand in the scene and tilt with it; positions are fractions of the stage from its centre */
const Words: React.FC<{ list: Array<[string, number, number, string?]>; depth?: number; className?: string }> = ({
  list,
  depth = 20,
  className = '',
}) => (
  <div className="vm-layer vm-front" data-tilt={depth} aria-hidden="true">
    {list.map(([text, x, y, lang]) => (
      <b key={text} lang={lang} className={`vm-word ${className}`} style={{ left: pct(0.5 + x), top: pct(0.5 + y) }}>
        {text}
      </b>
    ))}
  </div>
);

interface SceneProps {
  name: StageName;
  solved?: boolean;
  layout?: SiteLayout;
}

/** The place where the capsules act out one scene, with the words that belong to it. */
const Scene: React.FC<SceneProps> = ({ name, solved = true, layout = 0 }) => {
  if (name === 'voice')
    return (
      <div
              id="scene-voice"
              className="vm-stage vm-stage-voice"
              data-stage="voice"
              role="img"
              aria-label="A caller’s voice travels to a calendar and books a slot while the owner stays with a customer"
            >
              <div className="vm-layer vm-front" data-tilt="70">
                <b
                  className="vm-tag vm-slot"
                  style={{
                    left: pct(0.5 + SLOTS.x + ((SLOTS.pick % 6) - 2.5) * SLOTS.col),
                    top: pct(0.5 + SLOTS.y + (Math.floor(SLOTS.pick / 6) - 1) * SLOTS.row),
                  }}
                >
                  10:30
                </b>
              </div>
            </div>
    );
  if (name === 'web')
    return (
      <div
            id="scene-web"
            className="vm-stage vm-stage-web"
            data-stage="web"
            role="img"
            aria-label={`Capsules build a ${SITES[layout].toLowerCase()} while its owner points at it`}
          >
            <div className="vm-layer vm-panel" data-tilt="" aria-hidden="true">
              <div className="vm-bar">
                <i />
                <i />
                <i />
              </div>
            </div>
          </div>
    );
  if (name === 'flow')
    return (
      <div
            id="scene-flow"
            className="vm-stage vm-stage-flow"
            data-stage="flow"
            role="img"
            aria-label="Leads from Meta Ads, LinkedIn, a website form and WhatsApp flow into one CRM, then out as replies, booked calls and approvals"
          >
            <div className="vm-layer vm-front" data-tilt="26" aria-hidden="true">
              {FLOW_IN.map((l, i) => (
                <b key={l} className="vm-tag" style={{ left: pct(0.5 - FLOW.x), top: pct(0.5 + FLOW.in[i]) }}>
                  {l}
                </b>
              ))}
              <b className="vm-tag vm-tag-hub">
                One
                <br />
                CRM
              </b>
              {FLOW_OUT.map((l, i) => (
                <b key={l} className="vm-tag" style={{ left: pct(0.5 + FLOW.x), top: pct(0.5 + FLOW.out[i]) }}>
                  {l}
                </b>
              ))}
            </div>
          </div>
    );
  if (name === 'modules')
    return (
      <div
            id="scene-modules"
            className="vm-stage vm-stage-modules"
            data-stage="modules"
            role="img"
            aria-label="A doctor beside a patient, with 21 outpatient and 19 inpatient modules lined up below them"
          >
            <div className="vm-layer vm-front vm-counts" data-tilt="10" aria-hidden="true">
              <p style={{ bottom: pct(1 - MODULES.opTop) }}>
                <strong>21</strong> outpatient modules
              </p>
              <p style={{ bottom: pct(1 - MODULES.ipTop) }}>
                <strong>19</strong> inpatient modules
              </p>
            </div>
          </div>
    );
  if (name === 'can')
    return (
      <div
              id="scene-can"
              className="vm-stage vm-stage-can"
              data-stage="can"
              role="img"
              aria-label="Two students beside a car, with the signal on its CAN high and CAN low wires below"
            >
              <div className="vm-layer vm-front vm-bits" data-tilt="0" aria-hidden="true">
                {FRAME.map((bit, i) => (
                  <b key={i} style={{ left: pct((i + 0.5) / FRAME.length), top: pct(CAN.mid + CAN.swing + 0.09) }}>
                    {bit}
                  </b>
                ))}
              </div>
            </div>
    );
  const stage = (label: string, children?: React.ReactNode) => (
    <div id={`scene-${name}`} className={`vm-stage vm-stage-${name}`} data-stage={name} role="img" aria-label={label}>
      {children}
    </div>
  );
  switch (name) {
    case 'orb':
      return stage(
        'A caller speaks to Jill-Jill, drawn as a ball of moving capsules',
        <Words list={[['English', -0.09, -0.36], ['தமிழ்', 0.42, -0.4, 'ta'], ['हिन्दी', 0.42, 0.38, 'hi']]} depth={60} />
      );
    case 'handover':
      return stage('Jill-Jill passes the call and its transcript to a member of the team');
    case 'phone':
      return stage(
        'The same website on a phone, with a person standing beside it',
        <div
          className="vm-layer vm-panel vm-handset"
          data-tilt=""
          aria-hidden="true"
          style={{ left: pct(0.5 + PHONE.x), right: 'auto' }}
        />
      );
    case 'gauge':
      return stage('A speed gauge close to full, with a person cheering in front of it', <Words list={[['Core Web Vitals', 0, 0.44]]} />);
    case 'belt':
      return stage(
        'Work moves along a belt through three gates: read, act and approve',
        <Words list={[['Read', GATES[0], -0.32], ['Act', GATES[1], -0.32], ['You approve', GATES[2], -0.32]]} depth={0} />
      );
    case 'journey':
      return stage(
        'A patient walks from check-in to the doctor, the lab and the pharmacy',
        <Words list={(['Check-in', 'Doctor', 'Lab', 'Pharmacy'] as const).map((l, i) => [l, STOPS[i], -0.25])} depth={0} />
      );
    case 'apps':
      return stage(
        'A doctor, a nurse and a patient, each with an app connected to the same system',
        <Words list={(['Doctor', 'Nurse', 'Patient'] as const).map((l, i) => [l, USERS[i], 0.47])} />
      );
    case 'loop':
      return stage(
        solved ? 'A control loop whose output settles on its target' : 'A control loop whose output keeps swinging around its target',
        <Words className="vm-tag" list={(['Target', 'PID', 'Motor'] as const).map((l, i) => [l, BLOCKS.x[i], BLOCKS.y])} depth={26} />
      );
    case 'meet':
      return stage(
        'Two people talk in front of a calendar with one slot picked',
        <Words list={[['15 min', ((MEET.pick % 7) - 3) * MEET.col * 1.35, MEET.y + (Math.floor(MEET.pick / 7) - 1.5) * MEET.row]]} depth={72} className="vm-word-slot" />
      );
    case 'plans':
      return stage(
        'Five towers of capsules, one for each plan, from a website up to an enterprise solution',
        <Words
          className="vm-word-plan"
          list={(['Website', 'E-Commerce', 'SAAS', 'SAAS + App', 'Enterprise'] as const).map((l, i) => [
            l, PLANS.x[i] + 0.062, PLANS.floor - PLANS.n[i] * PLANS.step - 0.055,
          ])}
        />
      );
    case 'demos':
      return (
        <div id="scene-demos" className="vm-stage vm-stage-demos" data-stage="demos">
          <div className="vm-layer vm-front vm-solid" data-tilt="">
            {([['dental', 'Dental demo'], ['med-spa', 'Med spa demo']] as const).map(([path, label], i) => (
              <a key={path} className="vm-screen" style={{ left: pct(0.5 + DEMOS.x[i]), top: pct(0.5 + DEMOS.y) }} href={`/clinics/${path}`} aria-label={label}>
                <img src={`/clinics/shots/${path}-phone.webp`} width={480} height={1062} alt="" loading="lazy" decoding="async" />
              </a>
            ))}
          </div>
        </div>
      );
    default:
      return stage('People beside a large V made of blue and silver capsules');
  }
};

export default Scene;
