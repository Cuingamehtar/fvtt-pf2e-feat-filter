# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.7.2] - 2026-12-31

- Can no longer get filtration for actors you don't own when opening their character sheet.
- Higlight or hide feats that were taken maximum allowed number of times.

## [0.7.1] - 2026-11-05

- Update data for PF2e 8.7.0/SF2e 1.7.0

## [0.7.0] - 2026-10-08

- Update data for PF2e 8.6.0/SF2e 1.6.0
- Add handling of RE-automated lores

## [0.6.10] - 2026-09-23

- Update data for PF2e 8.5.1/SF2e 1.5.1
- Fix animal companion-related prerequisites being too strict

## [0.6.9] - 2026-09-04

- Update data for PF2e 8.5.0/SF2e 1.5.0

## [0.6.8] - 2026-08-29

- Fix lore-based prerequisites not working.
- Add skill substitution for "Chirurgeon" (Crafting -> Medicine) and "As on the Board, so on the Battlefield" (Games Lore -> Warfare Lore). Will consider higher of the two values for the target skill.
- Fix Efficient Alchemy feat prerequisite

## [0.6.7] - 2026-08-26

- Changed feat prerequisite tooltip from `aria-label` to `data-tooltip`.

## [0.6.6] - 2026-08-19

### New and updated prerequisites

- Fix Dual Weapon Reload

## [0.6.5] - 2026-08-19

### New and updated prerequisites

- Update prerequisites for PF2e 8.4.1/SF2e 1.4.1

## [0.6.4] - 2026-08-07

### New and updated prerequisites

- Update prerequisites for PF2e 8.4.0/SF2e 1.4.0

## [0.6.3] - 2026-07-09

### Fixed

- Fixed a couple of typos in SF predicates

## [0.6.2] - 2026-07-09

### Updated

- Made feet sheet prerequisite tooltip more readable. Shows which parts of the predicate are satisfied

### New and updated prerequisites

- Update prerequisites for PF2e 8.3.0

## [0.6.1] - 2026-06-06

### New and updated prerequisites

- Update prerequisites for PF2e 8.2.0

## [0.6.0] - 2026-05-17

### Added

- A new setting to filter ChoiceSet dialog menu options (either mark or hide feats with unsatisfied predicates)

## [0.5.3] - 2026-05-11

### New and updated prerequisites

- Update prerequisites for SF2e Playtest 10.0

## [0.5.2] - 2026-05-09

### Changes

- Module now recognizes the most recently clicked PC sheet, so it should work even on scenes with no tokens. The selection will reset whenever an actor sheet is opened or closed, or when a token is selected or deselected.

### New and updated prerequisites

- Update prerequisites for PF2e 8.1.2

## [0.5.1] - 2026-04-16

### New and updated prerequisites

- Update prerequisites for PF2e 8.0.2

## [0.5.0] - 2026-04-11

### Changes

- Update the required Foundry version to V14 to match the system version

### New and updated prerequisites

- Update prerequisites for SF2e 1.0.0

## [0.4.0] - 2026-04-04

### Added

- Add a check for the number of hands

### Changes

- Module now supports anachronism preview build

### New and updated prerequisites

- Update prerequisites for PF2e 7.12 and SF2e 0.0.10

## [0.3.5] - 2026-03-29

### Changes

- Update translations

## [0.3.4] - 2026-03-07

### New and updated predicates

- Update predicates for PF2e 7.11.2 and SF2e 0.0.7
- Fix some skill profficiency errors

## [0.3.3] - 2026-02-21

### New and updated predicates

- Update predicates for R&R playtest

## [0.3.2] - 2026-02-13

### New and updated predicates

- Update predicates for PF2e 7.10.1

## [0.3.1] - 2026-02-06

### New and updated predicates

- Update predicates for 7.10.0
- Add SF field test predicates for SF2e system

## [0.3.0] - 2026-01-17

### New and updated predicates

- Update predicates for 7.9.1

### Added

- Support for SF2e system

### Fixed

- Fix filter not updating on changing items on a character

## [0.2.7] - 2025-12-22

### Added

- Add support for unmapped modules by matching the predicate strings with mapped prerequisites

## [0.2.6] - 2025-12-07

### Added

- Add French localization (credits to **rectulo**)

## [0.2.5] - 2025-12-07

### Added

- Add extended roll option when a character has a familiar and associated predicates
- Add extended roll option for any versatile heritage

### New and updated predicates

- Add predicates for kineticist single / multiple elements

## [0.2.4] - 2025-12-04

### New and updated predicates

- Add predicates for 7.8.0 feats

## [0.2.3] - 2025-12-02

### Fixes

- Fix predicates not working for certain combination of options

## [0.2.2] - 2025-12-02

### Fixes

- Fix module attempting to highlight entries on other compendium tabs
- Fix Compendium Browser not highlighting items when opened directly

### Changes

- Remove predicate data from Compendium Browser items (now only stored in the config object)

## [0.2.1] - 2025-12-02

### Fixes

- Fix styles missing due to build configuration

## [0.2.0] - 2025-12-02

### Added

- Add an option to mark feats with unsatisfied predicates instead of hiding them
- Add highlights to satisfied and unsatisfied prerequisites on feat sheets

## [0.1.7] - 2025-11-30

### Added

- Add an option to ignore specific lores
- Add Polish localization (credits to **Lioheart**)

### New and updated predicates

- Fix Ultimate Skirmisher predicate

## [0.1.6] - 2025-11-18

### Added

- Add localization support including lore skills localization

## [0.1.5] - 2025-11-18

### Added

- Add optional setting to use extended predicates and roll options

### New and updated predicates

- Added predicates for PF2e playtest feats
- Added optional predicates for best lore, known spells, spellcasting traditions and proficiency, class HP, languages and senses.

## [0.1.4] - 2025-11-17

### Changes

- Made the list of predicates accessible at `CONFIG["pf2e-feat-filter"].predicates`

## [0.1.3] - 2025-11-17

### New and updated predicates

- Added SF2e Anachronism & Field Test predicates

## [0.1.2] - 2025-11-16

### Added

- Add this changelog file
- Add client setting to default to the user's character instead of showing the full list
- Add client setting to require open character sheet

### New and updated predicates

- kitsune fox form ("non-tailless-form")
- living hair ("witchs-armaments:hair")
- cultivation and spore orders satisfy leaf order prerequisite
