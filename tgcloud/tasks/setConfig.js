import { kv } from 'sdk';

/** @param {{ adminId?: number; cooldown?: number }} input */
export default async function (input) {
  if (typeof input.adminId === 'number') {
    await kv.set('config:admin_id', input.adminId);
    console.log('Админ установлен:', await kv.get('config:admin_id'));
  }
  if (typeof input.cooldown === 'number') {
    await kv.set('config:cooldown', input.cooldown);
    console.log('Кулдаун установлен:', await kv.get('config:cooldown'));
  }
}
