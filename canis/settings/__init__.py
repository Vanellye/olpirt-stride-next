"""CANIS Alpha versioned companion settings."""

import copy
import json
import math
import os
import tempfile
from pathlib import Path

SCHEMA = 'canis.settings'
VERSION = 1

COMPANIONS = {
    'YARO-0001': 'Yaro',
    'CANIS-ORIG-0001': 'Moss',
    'CANIS-ORIG-0002': 'Circuit',
}

TONES = {'friendly', 'calm', 'playful', 'formal'}
VERBOSITIES = {'concise', 'balanced', 'detailed'}
STYLES = {'conversational', 'structured', 'minimal'}


class SettingsError(ValueError):
    pass


def defaults(companion_id):
    if companion_id not in COMPANIONS:
        raise SettingsError('Unknown companion ID')

    return {
        'schema': SCHEMA,
        'version': VERSION,
        'companion': {
            'id': companion_id,
            'name': COMPANIONS[companion_id],
        },
        'personality': {
            'tone': 'friendly',
            'verbosity': 'balanced',
            'interaction_style': 'conversational',
        },
        'accessibility': {
            'text_scale': 1.0,
            'reduced_motion': False,
            'voice_enabled': False,
            'captions_enabled': True,
        },
        'privacy': {
            'memory_consent': False,
            'analytics_consent': False,
            'retention_days': 0,
        },
        'behavior': {
            'autonomous_actions': False,
            'external_device_control': False,
        },
    }


def require_keys(value, expected, path):
    if not isinstance(value, dict) or set(value) != set(expected):
        raise SettingsError(f'Invalid fields in {path}')


def require_bool(value, path):
    if type(value) is not bool:
        raise SettingsError(f'{path} must be boolean')


def validate(settings):
    require_keys(settings, {
        'schema', 'version', 'companion', 'personality',
        'accessibility', 'privacy', 'behavior',
    }, 'root')

    if settings['schema'] != SCHEMA or type(settings['version']) is not int:
        raise SettingsError('Invalid schema identity')

    if settings['version'] != VERSION:
        raise SettingsError('Unsupported settings version')

    companion = settings['companion']
    require_keys(companion, {'id', 'name'}, 'companion')

    if COMPANIONS.get(companion['id']) != companion['name']:
        raise SettingsError('Companion identity mismatch')

    personality = settings['personality']
    require_keys(personality, {
        'tone', 'verbosity', 'interaction_style',
    }, 'personality')

    if personality['tone'] not in TONES:
        raise SettingsError('Invalid tone')
    if personality['verbosity'] not in VERBOSITIES:
        raise SettingsError('Invalid verbosity')
    if personality['interaction_style'] not in STYLES:
        raise SettingsError('Invalid interaction style')

    accessibility = settings['accessibility']
    require_keys(accessibility, {
        'text_scale', 'reduced_motion', 'voice_enabled',
        'captions_enabled',
    }, 'accessibility')

    scale = accessibility['text_scale']
    if (
        isinstance(scale, bool)
        or not isinstance(scale, (int, float))
        or not math.isfinite(scale)
        or not 0.75 <= scale <= 2.0
    ):
        raise SettingsError('Invalid text scale')

    for key in ('reduced_motion', 'voice_enabled', 'captions_enabled'):
        require_bool(accessibility[key], f'accessibility.{key}')

    privacy = settings['privacy']
    require_keys(privacy, {
        'memory_consent', 'analytics_consent', 'retention_days',
    }, 'privacy')

    require_bool(privacy['memory_consent'], 'memory_consent')
    require_bool(privacy['analytics_consent'], 'analytics_consent')

    retention = privacy['retention_days']
    if type(retention) is not int or not 0 <= retention <= 3650:
        raise SettingsError('Invalid retention period')

    if not privacy['memory_consent'] and retention != 0:
        raise SettingsError('Retention requires memory consent')

    behavior = settings['behavior']
    require_keys(behavior, {
        'autonomous_actions', 'external_device_control',
    }, 'behavior')

    for key, value in behavior.items():
        require_bool(value, key)

    return settings


def migrate_v0(source):
    allowed = {
        'version', 'companion_id', 'companion_name', 'tone',
        'verbosity', 'text_scale', 'memory_enabled',
        'analytics_enabled',
    }

    if not isinstance(source, dict) or set(source) - allowed:
        raise SettingsError('Invalid legacy settings fields')

    if type(source.get('version')) is not int or source['version'] != 0:
        raise SettingsError('Expected legacy version 0')

    result = defaults(source.get('companion_id'))

    if source.get('companion_name', result['companion']['name']) != result['companion']['name']:
        raise SettingsError('Legacy companion identity mismatch')

    result['personality']['tone'] = source.get('tone', 'friendly')
    result['personality']['verbosity'] = source.get('verbosity', 'balanced')
    result['accessibility']['text_scale'] = source.get('text_scale', 1.0)

    memory = source.get('memory_enabled', False)
    analytics = source.get('analytics_enabled', False)
    require_bool(memory, 'memory_enabled')
    require_bool(analytics, 'analytics_enabled')

    result['privacy']['memory_consent'] = memory
    result['privacy']['analytics_consent'] = analytics

    return validate(result)


def migrate(source):
    snapshot = copy.deepcopy(source)

    if not isinstance(snapshot, dict):
        raise SettingsError('Settings must be an object')

    if snapshot.get('schema') == SCHEMA:
        return validate(snapshot)

    if snapshot.get('version') == 0:
        return migrate_v0(snapshot)

    raise SettingsError('Unknown or unsupported settings version')


def save_atomic(path, settings):
    path = Path(path)
    value = validate(copy.deepcopy(settings))
    path.parent.mkdir(parents=True, exist_ok=True)

    fd, temporary = tempfile.mkstemp(dir=path.parent)
    try:
        with os.fdopen(fd, 'w', encoding='utf-8') as stream:
            json.dump(value, stream, indent=2, sort_keys=True)
            stream.write('\n')
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temporary, path)
    except Exception:
        if os.path.exists(temporary):
            os.unlink(temporary)
        raise


def migrate_file(path):
    path = Path(path)
    original = json.loads(path.read_text(encoding='utf-8'))
    updated = migrate(original)
    save_atomic(path, updated)
    return updated
