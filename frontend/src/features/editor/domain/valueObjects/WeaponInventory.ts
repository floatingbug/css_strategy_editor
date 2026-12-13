export class WeaponInventory {
  constructor(
    readonly weaponId: string,
    readonly ammoInMagazine: number,
    readonly ammoInReserve: number,
  ) {}
}
