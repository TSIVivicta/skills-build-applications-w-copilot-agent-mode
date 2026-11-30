import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(_input: unknown) {
  if (!_input || typeof _input !== 'object') {
    throw Object.assign(new Error('Invalid activity input'), { status: 400 });
  }

  const input = _input as { userId?: unknown; teamId?: unknown; type?: unknown; minutes?: unknown };
  if (
    typeof input.userId !== 'string'
    || typeof input.teamId !== 'string'
    || typeof input.type !== 'string'
    || input.type.trim().length === 0
    || typeof input.minutes !== 'number'
    || !Number.isFinite(input.minutes)
    || input.minutes <= 0
  ) {
    throw Object.assign(new Error('Invalid activity input'), { status: 400 });
  }

  if (!mongoose.isValidObjectId(input.userId) || !mongoose.isValidObjectId(input.teamId)) {
    throw Object.assign(new Error('Invalid user or team ID'), { status: 400 });
  }

  const [user, team] = await Promise.all([
    User.findById(input.userId).lean(),
    Team.findById(input.teamId).lean(),
  ]);
  if (!user || !team) {
    throw Object.assign(new Error('User or team not found'), { status: 404 });
  }

  return Activity.create({
    user: user._id,
    team: team._id,
    type: input.type.trim(),
    minutes: input.minutes,
    points: input.minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(_input: unknown) {
  if (!_input || typeof _input !== 'object') {
    throw Object.assign(new Error('Invalid team input'), { status: 400 });
  }

  const input = _input as { name?: unknown; mascot?: unknown; members?: unknown };
  if (
    typeof input.name !== 'string'
    || input.name.trim().length === 0
    || typeof input.mascot !== 'string'
    || input.mascot.trim().length === 0
  ) {
    throw Object.assign(new Error('Team name and mascot are required'), { status: 400 });
  }

  if (input.members !== undefined && !Array.isArray(input.members)) {
    throw Object.assign(new Error('Team members must be an array'), { status: 400 });
  }

  const memberIds = (input.members as unknown[] | undefined) ?? [];
  if (memberIds.some((memberId) => typeof memberId !== 'string' || !mongoose.isValidObjectId(memberId))) {
    throw Object.assign(new Error('Invalid team member ID'), { status: 400 });
  }

  if (memberIds.length > 0) {
    const memberCount = await User.countDocuments({ _id: { $in: memberIds } });
    if (memberCount !== memberIds.length) {
      throw Object.assign(new Error('Team member not found'), { status: 404 });
    }
  }

  return Team.create({
    name: input.name.trim(),
    mascot: input.mascot.trim(),
    members: memberIds,
  });
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate<{ _id: mongoose.Types.ObjectId; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  if (totals.length === 0) return [];

  const teams = await Team.find({ _id: { $in: totals.map((total) => total._id) } }).lean();
  const teamNames = new Map(teams.map((team) => [team._id.toString(), team.name]));
  return totals
    .map((total) => ({
      teamName: teamNames.get(total._id.toString()) ?? 'Unknown team',
      totalPoints: total.totalPoints,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  if (!userEmail) {
    throw Object.assign(new Error('User email is required'), { status: 400 });
  }

  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }

  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  const workouts = await Workout.find().lean();
  const matchFocus = recentActivity?.type?.trim().toLowerCase() || user.fitnessGoal?.trim().toLowerCase();
  const goal = user.fitnessGoal?.trim().toLowerCase();

  const sorted = [...workouts].sort((a, b) => {
    const aMatch = a.focus.toLowerCase() === matchFocus || a.focus.toLowerCase() === goal;
    const bMatch = b.focus.toLowerCase() === matchFocus || b.focus.toLowerCase() === goal;
    return Number(bMatch) - Number(aMatch);
  });

  return sorted.map((workout) => {
    const focus = workout.focus.toLowerCase();
    const reasonParts: string[] = [];
    if (recentActivity && (focus === recentActivity.type.toLowerCase() || focus === matchFocus)) {
      reasonParts.push(`matches your recent ${recentActivity.type} activity`);
    }
    if (goal && focus === goal) {
      reasonParts.push(`supports your ${goal} goal`);
    }
    return {
      ...workout,
      reason: reasonParts.length > 0
        ? `This workout ${reasonParts.join(' and ')}.`
        : 'This workout is recommended for your current activity pattern.',
    };
  });
}

export { User };
