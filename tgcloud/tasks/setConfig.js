import { kv } from 'sdk';

/**
 * @param {{ adminId?: number; cooldown?: number }} input
 */
export default async function (input) {
    await kv.set('config:admin_id', input.adminId);
    console.log('Админ установлен:', await kv.get('config:admin_id'));
}
