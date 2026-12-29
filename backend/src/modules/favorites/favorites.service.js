import { notFound } from '../../lib/errors.js';
import { carsRepo } from '../cars/cars.repo.js';
import { favoritesRepo } from './favorites.repo.js';

export async function list(userId) {
  const cars = await Promise.all((await favoritesRepo.carIds(userId)).map((id) => carsRepo.findById(id)));
  return cars.filter((c) => c.status !== 'retired').map(({ vin, ...car }) => car);
}
export async function add(userId, carId) {
  if (!(await carsRepo.findById(carId))) throw notFound('Car');
  await favoritesRepo.add(userId, carId);
}
export const remove = (userId, carId) => favoritesRepo.remove(userId, carId);
