"""Strict validation for Ɣơ ARTIQ device profiles; no network side effects."""
import ipaddress

REQUIRED_PERMISSION_VALUES = {
    'discovery': {'read_only'}, 'configuration_read': {'scoped'},
    'configuration_write': {'approval_required'}, 'execute': {'explicit_approval_required'},
    'erase': {'denied'}, 'firmware_flash': {'denied'}, 'reboot': {'denied'},
    'unreviewed_write': {'denied'},
}
class ProfileError(ValueError):
    pass

def validate_profile(data):
    if not isinstance(data, dict) or data.get('profile_version') != 1:
        raise ProfileError('unsupported or missing profile_version')
    endpoint = data.get('endpoint')
    if not isinstance(endpoint, dict):
        raise ProfileError('endpoint must be an object')
    try:
        ipaddress.ip_address(endpoint.get('host', ''))
    except ValueError as exc:
        raise ProfileError('endpoint.host must be an IP address') from exc
    if endpoint.get('device_id') != 'core' or endpoint.get('driver') != 'artiq.coredevice.core.Core':
        raise ProfileError('device identity or driver is not explicitly supported')
    if endpoint.get('ref_period_seconds') != 1e-9:
        raise ProfileError('unexpected core reference period')
    controller = data.get('controller', {})
    if controller.get('name') != 'core_log' or controller.get('bind') != '::1' or controller.get('port') != 1380:
        raise ProfileError('controller profile does not match declared core_log endpoint')
    resources = data.get('resources')
    if not isinstance(resources, list) or not resources:
        raise ProfileError('resources must be a non-empty list')
    for item in resources:
        if not isinstance(item, dict) or not item.get('name') or item.get('mapping_status') != 'unresolved':
            raise ProfileError('resource mappings must remain explicitly unresolved until verified')
    permissions = data.get('permissions', {})
    for key, allowed in REQUIRED_PERMISSION_VALUES.items():
        if permissions.get(key) not in allowed:
            raise ProfileError(f'permission {key} violates the safe profile policy')
    safety = data.get('safety', {})
    if any(safety.get(key) is not False for key in ('automatic_activation','guessed_hardware_mapping','strap_actuation')):
        raise ProfileError('unsafe activation or inferred mapping setting')
    return data
