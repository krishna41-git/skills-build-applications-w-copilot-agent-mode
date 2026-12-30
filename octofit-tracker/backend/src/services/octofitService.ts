import { Types } from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

interface ActivityInput {
  userId?: unknown;
  teamId?: unknown;
  type?: unknown;
  minutes?: unknown;
}

interface TeamInput {
  name?: unknown;
  mascot?: unknown;
  members?: unknown;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: ActivityInput) {
  const { userId, teamId, type, minutes } = input ?? {};
  if (
    typeof userId !== 'string'
    || typeof teamId !== 'string'
    || !Types.ObjectId.isValid(userId)
    || !Types.ObjectId.isValid(teamId)
    || typeof type !== 'string'
    || type.trim().length === 0
    || typeof minutes !== 'number'
    || !Number.isFinite(minutes)
    || minutes <= 0
  ) {
    throw httpError(400, 'Invalid activity input');
  }

  const [user, team] = await Promise.all([
    User.exists({ _id: userId }),
    Team.exists({ _id: teamId }),
  ]);
  if (!user || !team) {
    throw httpError(404, 'Activity user or team does not exist');
  }

  return Activity.create({
    user: userId,
    team: teamId,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: TeamInput) {
  const { name, mascot, members = [] } = input ?? {};
  if (
    typeof name !== 'string'
    || name.trim().length === 0
    || typeof mascot !== 'string'
    || mascot.trim().length === 0
    || !Array.isArray(members)
    || members.some((member) => typeof member !== 'string' || !Types.ObjectId.isValid(member))
  ) {
    throw httpError(400, 'Invalid team input');
  }

  return Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members,
  });
}

export async function getLeaderboard() {
  return [];
}

export async function suggestWorkouts(_userEmail: string) {
  return Workout.find().limit(1).lean();
}

export { User };
