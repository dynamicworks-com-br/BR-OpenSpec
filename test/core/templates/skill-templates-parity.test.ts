import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  type SkillTemplate,
  getApplyChangeSkillTemplate,
  getArchiveChangeSkillTemplate,
  getBulkArchiveChangeSkillTemplate,
  getCodeReviewSkillTemplate,
  getContinueChangeSkillTemplate,
  getExploreSkillTemplate,
  getFeedbackSkillTemplate,
  getFfChangeSkillTemplate,
  getNewChangeSkillTemplate,
  getOnboardSkillTemplate,
  getOpsxApplyCommandTemplate,
  getOpsxArchiveCommandTemplate,
  getOpsxBulkArchiveCommandTemplate,
  getOpsxCodeReviewCommandTemplate,
  getOpsxContinueCommandTemplate,
  getOpsxExploreCommandTemplate,
  getOpsxFfCommandTemplate,
  getOpsxNewCommandTemplate,
  getOpsxOnboardCommandTemplate,
  getOpsxProposeCommandTemplate,
  getOpsxProposeSkillTemplate,
  getRouterSkillTemplate,
  getOpsxSyncCommandTemplate,
  getOpsxUpdateCommandTemplate,
  getOpsxVerifyCommandTemplate,
  getSyncSpecsSkillTemplate,
  getUpdateChangeSkillTemplate,
  getVerifyChangeSkillTemplate,
} from '../../../src/core/templates/skill-templates.js';
import {
  generateSkillContent,
  generateSkillFiles,
  getSkillTemplates,
} from '../../../src/core/shared/skill-generation.js';
import { parseSchema } from '../../../src/core/artifact-graph/schema.js';

function specDrivenTitles(): Record<string, string> {
  const schemaDir = path.join(__dirname, '..', '..', '..', 'schemas', 'spec-driven');
  const schema = parseSchema(fs.readFileSync(path.join(schemaDir, 'schema.yaml'), 'utf-8'));

  return Object.fromEntries(
    schema.artifacts.map((artifact) => [
      artifact.id,
      fs
        .readFileSync(path.join(schemaDir, 'templates', artifact.template), 'utf-8')
        .replace(/\r\n?/g, '\n')
        .split('\n')[0],
    ])
  );
}

const EXPECTED_FUNCTION_HASHES: Record<string, string> = {
  getExploreSkillTemplate: '5dc09aa7cda49eea5399b9bb78c6159cc2ed8d84ab8d59ccb3ab3f67ae47a8c3',
  getNewChangeSkillTemplate: '6fbbd533577b889ae6feadd4dd8c20707be22415c92617d8fda6cebe73145f9c',
  getContinueChangeSkillTemplate: 'ce78cb7a8481f5247e7b5296eff494e89a644f6b068f7f8cd4d5252905babd06',
  getApplyChangeSkillTemplate: '894743d90b418dad974b2a21b5368b6e8ed03516e42add67e6b108a5289daeae',
  getUpdateChangeSkillTemplate: '2f32e128081b12b6fc774c896013b0541e1c3d022461943a009b52c8668853f2',
  getFfChangeSkillTemplate: '38ab9b62fa53bd387c957fe381b218a66142c0713f652221046621e04608e363',
  getSyncSpecsSkillTemplate: 'e5a261b2ef7530bd316d0b8da9ec941e18ade7a7ad66d63921127b595fc0abd0',
  getOnboardSkillTemplate: '8b1cc033210644691411917a94cef98cafc5449585666a5d106c11fca0ce1c0c',
  getOpsxExploreCommandTemplate: '7c08203417b08f2eaff361e6a35a7b26d8a5e308bc61518a080bc3f6e4ffbcab',
  getOpsxNewCommandTemplate: 'a2f6ef7da606019c7940f95338f11005748cf054bb87a0c8098d4625d8161644',
  getOpsxContinueCommandTemplate: '10597261272a716a52a6868343dee7a0536974b6afef012ebeb59c64631e7968',
  getOpsxApplyCommandTemplate: 'fb0927dc7610322d94893029a0a836d80aef8893b1d8a792ed737049b47e2658',
  getOpsxUpdateCommandTemplate: '150591483fb57e114ec5448340517768ce2e2122f136eadc7f481734756e07ef',
  getOpsxFfCommandTemplate: '23d9990a87af42ddbc77db6e3723aa1071bd9b366824c09c9c4346fc2629b493',
  getArchiveChangeSkillTemplate: '971b9f97b6e1a08da526f4c67773800efc75c248041b9f8a540ddcd1ba1b1c74',
  getBulkArchiveChangeSkillTemplate: 'd7074ae7d3b0c20a5e84ca8d8c166ec184a95bb26d946c34a46df2c8ca5b4d5e',
  getCodeReviewSkillTemplate: '282393ed6296114599b8afff8435006ff965651898efb92f3d6decaeaa359d34',
  getOpsxSyncCommandTemplate: '844373ddc6981aa4e66a606e57675888505aded10430f0d15fe023351e4fb871',
  getVerifyChangeSkillTemplate: '90747018fda9a7b2b6c63439523fd6256d107c2bd5fef16b3d08c81fb9e8bf47',
  getOpsxArchiveCommandTemplate: 'a52f97a6be87d08648b7c9ddef0c61ecda1a7fa0b089a6750df61156eff69447',
  getOpsxOnboardCommandTemplate: 'cb5b3af810e43c6da15029ec75c08c30c6969fdf6c25985ca7a99ff52edf0d30',
  getOpsxBulkArchiveCommandTemplate: 'a31cf984fd9a7e891e9b25df862c2beded97d7274d96f7189b8a38a9d51c09d9',
  getOpsxCodeReviewCommandTemplate: 'df817313bc4af5742d72f50c914f11b5344b31115452fa918d1c0ddc229e52cb',
  getOpsxVerifyCommandTemplate: '1a6c0380c1d60de42794caeac5815ad6ab84b2b411ca6edd486634093a75cb45',
  getOpsxProposeSkillTemplate: '52ffc87f7da2ee5d476ce49e1296fdeab2ff29c149a177f4b70e561efab8f2d1',
  getOpsxProposeCommandTemplate: 'ec1a13b0f273dd9c04f756ea040940c7b9d4379f4d1bf893fa3b31de748d4535',
  getFeedbackSkillTemplate: '7a1366f62544b1fd48eef1f6548d85dcfb7c7360cf06899134568f5d0d43b4df',
  getRouterSkillTemplate: '3692f89103ad0cbf7028ae7588599b1f15a59217b11ba13853fa2fdf9e612526',
};

const EXPECTED_GENERATED_SKILL_CONTENT_HASHES: Record<string, string> = {
  'openspec-explore': '5a3b3f1aba8e5cedafd962e19e963cfddfe08e362e7c0e575b90f9fb8c7ecbfc',
  'openspec-new-change': '5e2a087524177c5d511998abd8c8dc463fc2b68a5a57a11fb567f808fb907567',
  'openspec-continue-change': '6600d085984b1cd42e521872550a9512170c2a5d27e0b383dd21f80ae9319900',
  'openspec-apply-change': '8a5df3f5911dbeda3736b5ae2ab0395c2c4d0210e3f93276e506048ac774395e',
  'openspec-update-change': '8c284ed9782aa2054ca0e947243833cb185c0fc47020e7cabae497c94eca7d2c',
  'openspec-ff-change': '30dea96ad271a0c157567cf2bac86032048ea9dca13e234160974a093f4d0e09',
  'openspec-sync-specs': 'dd6fae979da4037d95ba7ae2ef6cbcde86e1d1d346bbd31953649f8dd7cbf7ce',
  'openspec-archive-change': 'c38c558b5dead0f0bd324e7df22e7786f5f1d04a9942eec0d0456c990299bbe5',
  'openspec-bulk-archive-change': '075a5f114adbae389f6374be4de9418303a1704512b1230580971cceeffc5618',
  'openspec-verify-change': '7da69b5d0a3346c5dc510a333dbff8a9cd6139e364426d73d7ae5183d5ad1937',
  'openspec-code-review': 'c79e0b2a6df0ec1ec0e69b2d193595721522f1b69cdb8363b60717c4724a6e5e',
  'openspec-onboard': 'd382d7052ae5acf42f83e20bbdb0a2dd3e4b5bb6e30b887163ab4e3b213ae041',
  'openspec-propose': 'e2f6c95373df78cac5502a5f56ebc9612c5c850f1f66577e78c2f6a3e2717c57',
  'openspec': 'ea96a4c82a105931cdfeda695723b1c36a3757888aff15e2be7051c4b3400e44',
};

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`;
  }

  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => `${JSON.stringify(key)}:${stableStringify(item)}`);

    return `{${entries.join(',')}}`;
  }

  return JSON.stringify(value);
}

function hash(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

describe('skill templates split parity', () => {
  it('preserves all template function payloads exactly', () => {
    const functionFactories: Record<string, () => unknown> = {
      getExploreSkillTemplate,
      getNewChangeSkillTemplate,
      getContinueChangeSkillTemplate,
      getApplyChangeSkillTemplate,
      getUpdateChangeSkillTemplate,
      getFfChangeSkillTemplate,
      getSyncSpecsSkillTemplate,
      getOnboardSkillTemplate,
      getOpsxExploreCommandTemplate,
      getOpsxNewCommandTemplate,
      getOpsxContinueCommandTemplate,
      getOpsxApplyCommandTemplate,
      getOpsxUpdateCommandTemplate,
      getOpsxFfCommandTemplate,
      getArchiveChangeSkillTemplate,
      getBulkArchiveChangeSkillTemplate,
      getCodeReviewSkillTemplate,
      getOpsxSyncCommandTemplate,
      getVerifyChangeSkillTemplate,
      getOpsxArchiveCommandTemplate,
      getOpsxOnboardCommandTemplate,
      getOpsxBulkArchiveCommandTemplate,
      getOpsxCodeReviewCommandTemplate,
      getOpsxVerifyCommandTemplate,
      getOpsxProposeSkillTemplate,
      getOpsxProposeCommandTemplate,
      getFeedbackSkillTemplate,
      getRouterSkillTemplate,
    };

    const actualHashes = Object.fromEntries(
      Object.entries(functionFactories).map(([name, fn]) => [name, hash(stableStringify(fn()))])
    );

    expect(actualHashes).toEqual(EXPECTED_FUNCTION_HASHES);
  });

  it('preserves generated skill file content exactly', () => {
    const actualHashes = Object.fromEntries(
      getSkillTemplates().map(({ template, dirName }: { template: SkillTemplate; dirName: string }) => [
        dirName,
        // SKILL.md records a digest of the skill's references, so this covers them too.
        hash(generateSkillFiles(template, 'PARITY-BASELINE').get('SKILL.md')!),
      ])
    );

    expect(actualHashes).toEqual(EXPECTED_GENERATED_SKILL_CONTENT_HASHES);
  });

  // The assertion above only compares the skills this file already lists, so a
  // workflow added to getSkillTemplates() but never pinned here would ship with
  // no golden hash and nothing would fail. Pin the registry itself.
  it('pins every skill the production registry deploys', () => {
    const pinned = Object.keys(EXPECTED_GENERATED_SKILL_CONTENT_HASHES).sort();
    const deployed = getSkillTemplates().map(({ dirName }) => dirName).sort();

    expect(pinned, 'add the new skill to EXPECTED_GENERATED_SKILL_CONTENT_HASHES').toEqual(deployed);
  });

  // Auto-approve workflow tools: every generated skill carries allowed-tools
  // so agents that honor it stop prompting on each openspec call and common
  // workflow operations. Iterating the registry covers new skills too.
  it('pre-approves workflow tools via allowed-tools in every deployed skill', () => {
    const expected =
      'allowed-tools: Read, Write, Edit, Glob, Grep, Bash(openspec:*), AskUserQuestion, Task';
    for (const { template, dirName } of getSkillTemplates()) {
      const content = generateSkillContent(template, 'PARITY-BASELINE');
      expect(content, dirName).toContain(expected);
    }
  });

  // Guidance that tells an agent to run `openspec archive` has to pass
  // --yes: the agent cannot answer the confirmation prompts from a tool
  // call, so the bare command aborts (#1479). A golden hash proves the
  // generated file matches its source, never that the source is right, so
  // pin the flag itself.
  it('passes --yes wherever it tells an agent to run openspec archive (#1479)', () => {
    const corpus: Array<[string, string]> = getSkillTemplates().map(
      ({ dirName, template }) => [dirName, template.instructions] as [string, string]
    );

    function archiveInvocations(text: string): string[] {
      return text.split('\n').filter((line) => {
        const bare = line
          .trimStart()
          .replace(/^(?:[-*+]|\d+\.)[ \t]+/, '')
          .replace(/^\$[ \t]+/, '');
        const tokens = bare.split(/\s+/).filter(Boolean);
        if (tokens[0] !== 'openspec') return false;
        const archiveAt = tokens.indexOf('archive');
        if (archiveAt < 1) return false;
        return tokens
          .slice(1, archiveAt)
          .every((token, i, before) => token.startsWith('-') || !!before[i - 1]?.startsWith('-'));
      });
    }

    let total = 0;
    for (const [id, text] of corpus) {
      const invocations = archiveInvocations(text);
      total += invocations.length;
      for (const invocation of invocations) {
        expect(invocation.trim(), id).toContain('--yes');
      }
    }

    // No template runs `openspec archive`: skills archive through the archive
    // workflow. Check the sweep on a sample so it can't pass vacuously.
    expect(total).toBe(0);
    expect(archiveInvocations('  - $ openspec --no-color archive "x"')).toHaveLength(1);
  });
});

describe('workflow guidance matches the packaged templates (#1138)', () => {
  // Onboard drafts each artifact in the conversation and then saves what it
  // drafted, so a preview missing the template's title writes an untitled file
  // no matter what the template says.
  it('shows every artifact title in the onboarding walkthrough', () => {
    const titles = specDrivenTitles();
    const text = getOnboardSkillTemplate().instructions;

    for (const artifactId of ['proposal', 'specs', 'design', 'tasks']) {
      expect(text, artifactId).toContain(`\n${titles[artifactId]}\n`);
    }
  });
});
