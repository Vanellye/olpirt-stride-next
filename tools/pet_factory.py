"""Standalone CANIS companion factory and draft validator."""

import json
import tempfile
import uuid

from dataclasses import asdict, dataclass
from pathlib import Path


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
    memory_consent: bool = False
    analytics_consent: bool = False
    autonomous_actions: bool = False
    external_device_control: bool = False
    status: str = 'pending_approval'


def create_pet(name, archetype):
    if not isinstance(name, str) or not name.strip():
        raise ValueError('Companion name is required')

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
    )


def validate_draft(data):
    required = {
        'draft_id', 'name', 'archetype', 'personality',
        'accessibility', 'memory_consent', 'analytics_consent',
        'autonomous_actions', 'external_device_control', 'status',
    }

    if not isinstance(data, dict) or set(data) != required:
        raise ValueError('Invalid draft fields')

    if not isinstance(data['draft_id'], str) or not data['draft_id']:
        raise ValueError('Invalid draft identity')

    if not isinstance(data['name'], str) or not data['name'].strip():
        raise ValueError('Invalid companion name')

    if data['archetype'] not in ARCHETYPES:
        raise ValueError('Unknown companion archetype')

    if data['status'] != 'pending_approval':
        raise ValueError('Unexpected draft status')

    for field in (
        'memory_consent',
        'analytics_consent',
        'autonomous_actions',
        'external_device_control',
    ):
        if type(data[field]) is not bool:
            raise ValueError(f'Invalid {field}')

    return data


def save_draft(draft, directory):
    directory = Path(directory)
    directory.mkdir(parents=True, exist_ok=True)

    destination = directory / f'{draft.draft_id}.json'

    if destination.exists():
        raise FileExistsError(destination)

    with tempfile.NamedTemporaryFile(
        mode='w',
        encoding='utf-8',
        dir=directory,
        suffix='.tmp',
        delete=False,
    ) as stream:
        json.dump(asdict(draft), stream, indent=2, sort_keys=True)
        stream.write('\n')
        temporary = Path(stream.name)

    temporary.replace(destination)
    return destination


def validate_directory(directory):
    results = []

    for path in sorted(Path(directory).glob('*.json')):
        data = json.loads(path.read_text(encoding='utf-8'))
        validate_draft(data)
        results.append(path.name)

    return results


def main():
    directory = Path('canis/pets/drafts')
    existing = validate_directory(directory)

    print(f'Validated {len(existing)} existing drafts.')

    for filename in existing:
        print(f'  preserved: {filename}')

    print('No existing draft was modified or replaced.')


if __name__ == '__main__':
    main()
