# SOURCE INVENTORY

THE ARCHIVE is a derived public museum. The recovered ZIPs, folders, databases and Git objects remain **THE SOURCE**. Museum data summarizes or excerpts them; it never replaces, normalizes or repairs the originals.

## Scope

Counts below include only preserved project material. Tool-managed working directories injected during extraction were excluded before inventorying: they do not appear in counts, trees, chronology or authorship.

| Collection | Preserved archive | Public inventory scope |
|---:|---|---|
| 001 | JollyBot | 10 project files; 2 JavaScript source files; monolithic command entrypoint and private state artifacts |
| 002 | Chizuru | 42 project files; 35 JavaScript files; 33 command modules and hybrid inline systems |
| 003 | Nyox-1 | 29 author-relevant files; 24 JavaScript files including 22 command modules |
| 004 | Violet-Discord-Bot | 71 author-relevant files; 66 JavaScript files including 64 command files |
| 005 | PapiEdgerBot | 35 project files; 29 JavaScript files; 26 command modules |
| 006 | Bad-Bunny-Oficial-Server-Bot | 105 working-tree files; 97 JavaScript files; 94 command modules; shallow Git repository |
| 007 | Jollys-Utilities | 25 project files; 17 JavaScript files; 14 command modules; 3 executable templates |
| 008 | Benito-Bot-1 | 114 project files; 106 JavaScript files; 103 command modules plus one template |
| 009 | BOT-PERDIDO-EN-MADRID-OFICIAL | 35 project files; 26 JavaScript files; 23 command modules plus 2 executable templates |
| 010 | BOT-PERDIDO-EN-MADRID | 3 project files; one zero-byte JavaScript entrypoint |
| 011 | BBBv5 | 54 project/dependency files; 47 command JavaScript files; 3 executable templates; empty bootstrap |
| 012 | Mascotas-Botttttt | 16 project files; 11 JavaScript files; 8 command modules |

Counts describe different honest scopes because the archives differ: some include Git history, database artifacts or executable templates, while others are only partial states.

## Date policy

All dates are labeled as **FILESYSTEM TRACE**, **PRESERVED STATE TRACE**, **GIT TRACE**, **LATE TOOLING TRACE** or **CONTEXT**. A timestamp is evidence that a file or commit survived with that date; it is not automatically a creation date. Mass-identical dates may indicate copying or import. The 2026 entry describes recovery context only.

## Public security boundary

The public museum does not contain:

- platform user, guild, channel, role, message, application or emoji identifiers;
- authentication tokens, service keys, access credentials or authorization headers;
- webhook, private, invite or credential-bearing repository URLs;
- raw database rows, message bodies, profile values, invite codes or external-service usernames;
- Git reflog URLs, author contact metadata, unreachable private objects or source-embedded image payloads.

When structure matters, snippets use typed placeholders such as [REDACTED_DISCORD_CHANNEL_ID]. Every museum artifact carries a redactions array. Raw databases and raw Git internals remain restricted source material and must never be bundled as browser assets.

## Provenance and relationships

JollyBot and Chizuru retain an upstream DBD.js scaffold history. That history documents scaffold provenance, not the bots’ own chronology.

The file evidence supports a direct code-family path:

    Bad-Bunny-Oficial-Server-Bot
      → Benito-Bot-1
        → BOT-PERDIDO-EN-MADRID-OFICIAL

Shared paths, byte-identical files, edited copies, state names and deployment leftovers support that code relationship. The owner-supplied archive identities add a different grouping: Bunny contains Bad-Bunny-Oficial, Benito and BBBv5; Bot Perdido contains the official economy snapshot and the zero-byte snapshot. BBBv5 is therefore a confirmed member of Bunny by owner memory, while direct file-by-file ancestry remains unproven. BOT-PERDIDO-EN-MADRID-OFICIAL can belong to Bot Perdido as an identity and still retain code-family evidence linking it to Benito. Violet and PapiEdgerBot share a 19-file music family; direction is not asserted.

## Lineage folders

`js/data/lineages.js` contains exactly two folder records. Drops remain references to the existing 12 project IDs; folders never replace or merge their source inventories. `displayOrder` follows the collection catalog only. Each drop carries its own `TRACE WINDOW`, and no monotonic release, creation or version chronology is inferred across a folder.

Both folders contain an internal editorial selection. `BUNNY EDITION` selects nine artifacts and covers all three Bunny snapshots. `PERDIDO EDITION` selects five artifacts across both Bot Perdido snapshots, necessarily including the zero-byte entrypoint artifact. Both set `isSnapshot: false`: neither is an extra snapshot, project or reconstruction of missing code.

## Derivation rule

Public data in js/data/ is a curated, sanitized projection. Original spelling, case, slang, typos and comments remain unchanged inside quoted excerpts except where a typed security placeholder replaces private material. If museum data and a preserved original ever disagree, **THE SOURCE wins**.

Each collection also carries evidence and interpretation fields:

- `epitaph` is a short museum caption grounded in the audited shape of the project;
- `topBugs` lists only defects or inconsistencies visible in a named source location;
- `firstLine` records the first non-empty line preserved in the audited entrypoint, never a claim about the first line historically written; an empty entrypoint uses `code: null`;
- `ownerMemory` stays `null` until the owner answers a project-by-project interview question;
- `archiveQuestion` links one evidence-specific prompt to an existing artifact and keeps `answer: null` until the owner responds;
- `hazard` rates the risk or absurdity of reviving the unsanitized snapshot, not project quality;
- `worstFile` is an exceptional, evidence-linked exhibit about one file and never a “worst project” label;
- artifact-level `wtf` and `awards` select evidence for WHAT THE FUCK WAS I THINKING? and the HALL OF SHAME.

The last two exhibits use affectionate humor requested by the owner, but their citations remain source-based and sanitized. They never infer private incidents, user impact or production behavior that the preserved code cannot prove.

## Snapshot hazard scale

The fixed labels are `1 SAFE TO OPEN`, `2 QUESTIONABLE MATERIAL`, `3 DO NOT DEPLOY`, `4 CODE BIOHAZARD` and `5 CONTAINMENT FAILURE`. A rationale must cite properties of the recovered snapshot such as empty or missing bootstraps, obsolete runtimes, unsafe operational commands, inconsistent state, parse failures or private credentials. The score answers “how carefully would this exact snapshot need to be handled before execution?”; it does not rank ambition, craftsmanship or historical value.

`worstFile` is singular by design. Its verdict names a real source file, summarizes measurable evidence and links only to artifacts from the same collection. All other collections store `null`. Security redactions still apply to the verdict and every linked excerpt.

## Owner interview boundary

Owner recollections are oral-history material, not filesystem evidence. They are collected by real identity after the technical audit as an open `OWNER MEMORY` plus the answer to one artifact-linked `archiveQuestion`, and visibly attributed to the owner. The final flow has nine interview identities: seven standalone projects plus Bunny and Bot Perdido. Folder-level answers are primary; per-drop interview fields may remain as pending/legacy evidence without creating extra interviews. Values remain hidden while null. A recollection may explain intent, name a favorite or identify something forgotten; it does not change timestamps, source excerpts or audit conclusions.
