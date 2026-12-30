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
  const totals = await Activity.aggregate<{ _id: Types.ObjectId; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  const teams = await Team.find({
    _id: { $in: totals.map(({ _id }) => _id) },
  }).lean();
  const teamNames = new Map(teams.map((team) => [team._id.toString(), team.name]));

  return totals
    .map(({ _id, totalPoints }) => ({
      teamName: teamNames.get(_id.toString()),
      totalPoints,
    }))
    .filter((entry): entry is { teamName: string; totalPoints: number } => entry.teamName !== undefined)
    .sort((left, right) => right.totalPoints - left.totalPoints)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) {
    throw httpError(404, 'User not found');
  }

  const recentActivities = await Activity.find({ user: user._id })
    .sort({ occurredAt: -1 })
    .limit(10)
    .lean();
  const recentFocus = recentActivities
    .map((activity) => activity.type)
    .find((type): type is string => typeof type === 'string' && type.length > 0);
  const focus = recentFocus ?? user.fitnessGoal;

  const workout = await Workout.findOne({
    $or: [
      { focus },
      { focus: user.fitnessGoal },
    ],
  }).lean();
  const fallback = workout ?? await Workout.findOne().lean();
  if (!fallback) return [];

  const reason = recentFocus
    ? `Matched to your recent ${recentFocus} activity.`
    : `Matched to your ${user.fitnessGoal} fitness goal.`;
  return [{ ...fallback, reason }];
}

export { User };
