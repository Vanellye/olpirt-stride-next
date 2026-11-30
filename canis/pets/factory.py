"""CANIS digital companion proposal factory."""

from dataclasses import asdict, dataclass
from pathlib import Path
import json
import re
import uuid


ARCHETYPES = {
    'explorer': ('playful', 'balanced', 'conversational'),
    'guardian': ('calm', 'concise', 'structured'),
    'scholar': ('formal', 'detailed', 'structured'),
    'friend': ('friendly', 'balanced', 'conversational'),
}


@dataclass(frozen=True)
class PetDraft:
    draft_id: str
    name: str
    archetype: str
    personality: dict
    accessibility: dict
    memory_consent: bool
    analytics_consent: bool
    autonomous_actions: bool
    external_device_control: bool
    status: str


def create_pet(name, archetype):
    if not isinstance(name, str) or not name.strip():
        raise ValueError('A companion name is required')

    if archetype not in ARCHETYPES:
        raise ValueError('Unknown companion archetype')

    tone, verbosity, style = ARCHETYPES[archetype]

    return PetDraft(
        draft_id=f'pet-draft-{uuid.uuid4()}',
        name=name.strip(),
        archetype=archetype,
        personality={
            'tone': tone,
            'verbosity': verbosity,
            'interaction_style': style,
        },
        accessibility={
            'text_scale': 1.0,
            'reduced_motion': False,
            'voice_enabled': False,
            'captions_enabled': True,
        },
        memory_consent=False,
        analytics_consent=False,
        autonomous_actions=False,
        external_device_control=False,
        status='pending_approval',
    )


def save_draft(draft, directory='canis/pets/drafts'):
    destination = Path(directory)
    destination.mkdir(parents=True, exist_ok=True)

    path = destination / f'{draft.draft_id}.json'
    temporary = path.with_suffix('.tmp')

    temporary.write_text(
        json.dumps(asdict(draft), indent=2, sort_keys=True) + '\n',
        encoding='utf-8',
    )

    temporary.replace(path)
    return path


def create_batch(concepts, directory='canis/pets/drafts'):
    drafts = []

    for concept in concepts:
        draft = create_pet(concept['name'], concept['archetype'])
        save_draft(draft, directory)
        drafts.append(draft)

    return drafts


def main():
    concepts = [
        {'name': 'Nova', 'archetype': 'explorer'},
        {'name': 'Sage', 'archetype': 'scholar'},
        {'name': 'Ember', 'archetype': 'friend'},
        {'name': 'Aster', 'archetype': 'guardian'},
    ]

    drafts = create_batch(concepts)

    for draft in drafts:
        print(f'{draft.name}: {draft.status} ({draft.draft_id})')

    print(f'Created {len(drafts)} companion proposals.')


if __name__ == '__main__':
    main()
