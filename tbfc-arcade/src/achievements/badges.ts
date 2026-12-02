import fortress from '../art/challenges/fortress.png?url';
import roadWarriors from '../art/challenges/road-warriors.png?url';
import whosAvailableTonight from '../art/challenges/whos-available-tonight.png?url';
import clubHistorian from '../art/challenges/club-historian.png?url';
import weatherEnjoyer from '../art/challenges/weather-enjoyer.png?url';
import nightShift from '../art/challenges/night-shift.png?url';
import theLongHaul from '../art/challenges/the-long-haul.png?url';
import movingOnUp from '../art/challenges/moving-on-up.png?url';
import startedFromTheBottom from '../art/challenges/started-from-the-bottom.png?url';
import champions from '../art/challenges/champions.png?url';
import smallSidedBigHeart from '../art/challenges/small-sided-big-heart.png?url';
import matchdayOne from '../art/challenges/matchday-one.png?url';
import wrongWayMate from '../art/challenges/wrong-way-mate.png?url';
import woodworkEnthusiast from '../art/challenges/woodwork-enthusiast.png?url';
import thatWasFun from '../art/challenges/that-was-fun.png?url';
import participationTrophy from '../art/challenges/participation-trophy.png?url';
import lastManStanding from '../art/challenges/last-man-standing.png?url';
import lessIsMore from '../art/challenges/less-is-more.png?url';
import fromDowntown from '../art/challenges/from-downtown.png?url';
import noTrespassing from '../art/challenges/no-trespassing.png?url';
import fiveAlive from '../art/challenges/five-alive.png?url';
import thatsALiability from '../art/challenges/thats-a-liability.png?url';
import iDidntHearNoBell from '../art/challenges/i-didnt-hear-no-bell.png?url';
import smashAndGrab from '../art/challenges/smash-and-grab.png?url';
import houseParty from '../art/challenges/house-party.png?url';
import airTrafficControl from '../art/challenges/air-traffic-control.png?url';
import physicsIsPhun from '../art/challenges/physics-is-phun.png?url';
import itsNotOver from '../art/challenges/its-not-over.png?url';
import istanbul from '../art/challenges/istanbul.png?url';
import neverSayDie from '../art/challenges/never-say-die.png?url';
import giantKiller from '../art/challenges/giant-killer.png?url';
import feelingHot from '../art/challenges/feeling-hot.png?url';
import turfBurner from '../art/challenges/turf-burner.png?url';
import fightFireWithFire from '../art/challenges/fight-fire-with-fire.png?url';
import fireExtinguisher from '../art/challenges/fire-extinguisher.png?url';
import absoluteInferno from '../art/challenges/absolute-inferno.png?url';
import atlantaSummer from '../art/challenges/atlanta-summer.png?url';
import highRiser from '../art/challenges/high-riser.png?url';
import parksidePlayer from '../art/challenges/parkside-player.png?url';
import gulchGreatness from '../art/challenges/gulch-greatness.png?url';
import marathonMan from '../art/challenges/marathon-man.png?url';
import totalFootball from '../art/challenges/total-football.png?url';
import theCraftsman from '../art/challenges/the-craftsman.png?url';
import tasteTheTurf from '../art/challenges/taste-the-turf.png?url';
import mexicanHatTrick from '../art/challenges/mexican-hat-trick.png?url';
import iceKing from '../art/challenges/ice-king.png?url';
import offTheMark from '../art/challenges/off-the-mark.png?url';
import goalMachine from '../art/challenges/goal-machine.png?url';
import certifiedBaller from '../art/challenges/certified-baller.png?url';
import fromTheSpot from '../art/challenges/from-the-spot.png?url';
import threesCompany from '../art/challenges/threes-company.png?url';
import brickWall from '../art/challenges/brick-wall.png?url';
import weAreTurfBurners from '../art/challenges/we-are-turf-burners.png?url';
import fridayNightLights from '../art/challenges/friday-night-lights.png?url';
import kingOfTheMill from '../art/challenges/king-of-the-mill.png?url';
import stationSoccer from '../art/challenges/station-soccer.png?url';
import littleLeague from '../art/challenges/little-league.png?url';

/** Approved badge batches; challenges without artwork retain their text cards. */
export const challengeBadges:Record<string,string> = {
  'ACH-089':fortress,
  'ACH-090':roadWarriors,
  'ACH-091':whosAvailableTonight,
  'ACH-092':clubHistorian,
  'ACH-107':weatherEnjoyer,
  'ACH-108':nightShift,

  'ACH-082':theLongHaul,
  'ACH-083':movingOnUp,
  'ACH-084':startedFromTheBottom,
  'ACH-085':champions,

  'ACH-079':smallSidedBigHeart,
  'ACH-081':matchdayOne,
  'ACH-095':wrongWayMate,
  'ACH-096':woodworkEnthusiast,
  'ACH-103':thatWasFun,
  'ACH-104':participationTrophy,

  'ACH-074':lastManStanding,
  'ACH-075':lessIsMore,
  'ACH-076':fromDowntown,
  'ACH-077':noTrespassing,
  'ACH-078':fiveAlive,

  'ACH-030':thatsALiability,
  'ACH-062':iDidntHearNoBell,
  'ACH-064':smashAndGrab,
  'ACH-069':houseParty,
  'ACH-073':airTrafficControl,

  'ACH-050':physicsIsPhun,
  'ACH-057':itsNotOver,
  'ACH-058':istanbul,
  'ACH-059':neverSayDie,
  'ACH-061':giantKiller,

  'ACH-045':feelingHot,
  'ACH-046':turfBurner,
  'ACH-048':fightFireWithFire,
  'ACH-049':fireExtinguisher,
  'ACH-047':absoluteInferno,
  'ACH-040':atlantaSummer,
  'ACH-001':tasteTheTurf,
  'ACH-002':offTheMark,
  'ACH-004':goalMachine,
  'ACH-005':certifiedBaller,
  'ACH-006':fromTheSpot,
  'ACH-008':threesCompany,
  'ACH-012':brickWall,
  'ACH-013':weAreTurfBurners,
  'ACH-015':totalFootball,
  'ACH-023':theCraftsman,
  'ACH-024':mexicanHatTrick,
  'ACH-025':marathonMan,
  'ACH-041-school':fridayNightLights,
  'ACH-041-mill':kingOfTheMill,
  'ACH-041-westend':stationSoccer,
  'ACH-041-southside':littleLeague,
  'ACH-041-topdeck':highRiser,
  'ACH-041-eastside':parksidePlayer,
  'ACH-041-gulch':gulchGreatness,
  'EXP-118':iceKing,
};
export const badgePreviewIds=['ACH-089','ACH-090','ACH-091','ACH-092','ACH-107','ACH-108','ACH-082','ACH-083','ACH-084','ACH-085','ACH-079','ACH-081','ACH-095','ACH-096','ACH-103','ACH-104','ACH-074','ACH-075','ACH-076','ACH-077','ACH-078','ACH-030','ACH-062','ACH-064','ACH-069','ACH-073','ACH-050','ACH-057','ACH-058','ACH-059','ACH-061','ACH-045','ACH-046','ACH-048','ACH-049','ACH-047','ACH-040','ACH-041-topdeck','ACH-041-eastside','ACH-041-gulch','ACH-025','ACH-015','ACH-023','ACH-041-school','ACH-041-mill','ACH-041-westend','ACH-041-southside','ACH-006','ACH-008','ACH-012','ACH-013','ACH-002','ACH-004','ACH-005','ACH-001','ACH-024','EXP-118'];
