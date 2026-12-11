## ADDED Requirements

### Requirement: Hamster Cage Pass item icon

The ZZZ update script SHALL maintain the Hamster Cage Pass icon (the item that
gates Agent skills past Lv. 11) through the shared item icon upload step
(`gate-item-icons`):

| asset path                                               | item              | source                                                                                                                                |
| -------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `/assets/zenless-zone-zero/items/hamster-cage-pass.webp` | Hamster Cage Pass | `https://act-webstatic.hoyoverse.com/event-static-hoyowiki-admin/2024/09/02/605040b0959e22d31a72e6ef74f064d6_1535631515243165006.png` |

The source is the icon of HoYoWiki ZZZ entry 33. It is already square, so no
crop is declared. The script SHALL accept `--reupload-items` to force it, and a
failure SHALL warn without aborting the run.

#### Scenario: Icon uploaded once

- **WHEN** the ZZZ script runs and the icon is not on ImageKit
- **THEN** it is uploaded to `/assets/zenless-zone-zero/items/hamster-cage-pass.webp` after the catalogs are written, and a later run skips it

#### Scenario: Source unavailable

- **WHEN** the icon source returns an error
- **THEN** the run warns naming `hamster-cage-pass` and the agent, disc, W-Engine and Bangboo catalogs are still regenerated
