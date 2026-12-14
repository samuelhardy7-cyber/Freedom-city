import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createInitialProgressionState,
  evaluateChallenges,
  GARAGE_CATALOG,
  getUpgradedVehicleSpec,
  purchaseOrEquipAccessory,
  purchaseOrEquipOutfit,
  purchaseVehicle,
  purchaseVehicleUpgrade,
  recordVisitedDistrict,
  selectGarageVehicle,
} from './progressionSystem';

describe('progressionSystem & economy', () => {
  it('purchases and selects vehicles when player has sufficient funds', () => {
    const prog = createInitialProgressionState();
    let money = 500;

    // Cannot afford Apex GT ($1500)
    const failRes = purchaseVehicle(money, prog, 'sports');
    assert.equal(failRes.success, false);
    assert.equal(failRes.money, 500);
    assert.ok(!prog.ownedVehicles.includes('sports'));

    // Can afford Street Moto ($450)
    const buyMoto = purchaseVehicle(money, prog, 'motor');
    assert.equal(buyMoto.success, true);
    assert.equal(buyMoto.money, 50);
    assert.ok(prog.ownedVehicles.includes('motor'));
    assert.equal(prog.activeGarageVehicle, 'motor');

    // Switch back to starter sedan
    assert.equal(selectGarageVehicle(prog, 'sedan'), true);
    assert.equal(prog.activeGarageVehicle, 'sedan');
  });

  it('upgrades owned vehicle and scales performance specs', () => {
    const prog = createInitialProgressionState();
    const baseSpec = getUpgradedVehicleSpec('sedan', prog.vehicleUpgrades.sedan);

    const upRes = purchaseVehicleUpgrade(1000, prog, 'sedan', 'engine');
    assert.equal(upRes.success, true);
    assert.equal(upRes.money, 750);
    assert.equal(prog.vehicleUpgrades.sedan.engine, 1);

    const upgradedSpec = getUpgradedVehicleSpec('sedan', prog.vehicleUpgrades.sedan);
    assert.ok(upgradedSpec.maxSpeed > baseSpec.maxSpeed);
    assert.ok(upgradedSpec.accel > baseSpec.accel);
  });

  it('unlocks outfits and accessories with cash and applies customization', () => {
    const prog = createInitialProgressionState();
    const outfitRes = purchaseOrEquipOutfit(300, prog, 'urban_hoodie');
    assert.equal(outfitRes.success, true);
    assert.equal(outfitRes.money, 140);
    assert.equal(prog.customization.outfitId, 'urban_hoodie');

    const accRes = purchaseOrEquipAccessory(outfitRes.money, prog, 'cap');
    assert.equal(accRes.success, true);
    assert.equal(accRes.money, 20);
    assert.equal(prog.customization.accessoryId, 'cap');
  });

  it('evaluates challenges once and awards cash rewards cleanly', () => {
    const prog = createInitialProgressionState();
    prog.totalDistance = 320;
    recordVisitedDistrict(prog, 'downtown');
    recordVisitedDistrict(prog, 'residential');
    recordVisitedDistrict(prog, 'industrial');
    recordVisitedDistrict(prog, 'coastal');
    prog.topSpeedKmh = 92;

    const firstEval = evaluateChallenges(prog);
    assert.equal(firstEval.newlyCompleted.length, 3);
    assert.equal(firstEval.rewardEarned, 250 + 450 + 300);

    // Re-evaluating does not double-award
    const secondEval = evaluateChallenges(prog);
    assert.equal(secondEval.newlyCompleted.length, 0);
    assert.equal(secondEval.rewardEarned, 0);
  });

  it('includes all 28 categorized vehicles in GARAGE_CATALOG and purchases new vehicles cleanly', () => {
    assert.equal(GARAGE_CATALOG.length, 28);
    for (const k of [
      'firetruck',
      'ambulance',
      'taxi',
      'box_truck',
      'muscle',
      'military_tank',
      'military_humvee',
      'military_truck',
      'prop_plane',
      'fighter_jet',
      'carriage',
      'rickshaw',
      'oxcart',
    ] as const) {
      assert.ok(GARAGE_CATALOG.some((v) => v.kind === k), `expected ${k} in GARAGE_CATALOG`);
    }
    const categories = new Set(GARAGE_CATALOG.map((v) => v.category));
    assert.deepEqual([...categories].sort(), ['adventure', 'air', 'marine', 'street']);

    const prog = createInitialProgressionState();
    const buyVespa = purchaseVehicle(1000, prog, 'vespa');
    assert.equal(buyVespa.success, true);
    assert.equal(prog.activeGarageVehicle, 'vespa');

    const buyCarriage = purchaseVehicle(1000, prog, 'carriage');
    assert.equal(buyCarriage.success, true);
    assert.equal(prog.activeGarageVehicle, 'carriage');

    const buyHyper = purchaseVehicle(5000, prog, 'hypercar');
    assert.equal(buyHyper.success, true);
    assert.equal(prog.activeGarageVehicle, 'hypercar');

    const buyYacht = purchaseVehicle(5000, prog, 'yacht');
    assert.equal(buyYacht.success, true);
    assert.equal(prog.activeGarageVehicle, 'yacht');

    const buyHeli = purchaseVehicle(5000, prog, 'helicopter');
    assert.equal(buyHeli.success, true);
    assert.equal(prog.activeGarageVehicle, 'helicopter');
  });
});
