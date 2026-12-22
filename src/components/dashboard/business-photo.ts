import type { StaticImageData } from "next/image";
import cafe from "@/assets/business/cafe.jpg";
import carService from "@/assets/business/car-service.jpg";
import gym from "@/assets/business/gym.jpg";
import photography from "@/assets/business/photography.jpg";
import barber from "@/assets/landing/barber.jpg";
import dentalClinic from "@/assets/landing/dental-clinic.jpg";
import khinkali from "@/assets/landing/khinkali-top.jpg";
import mountains from "@/assets/landing/mountains.jpg";
import nailPolish from "@/assets/landing/nail-polish.jpg";
import type { BusinessType } from "@/lib/domain";

/** Pictures for choosing a business type; "other" has none. They never appear on customers' websites. */
export const BUSINESS_PHOTO: Record<BusinessType, StaticImageData | null> = {
  beauty_salon: nailPolish,
  barbershop: barber,
  gym,
  restaurant: khinkali,
  cafe,
  hotel: mountains,
  dental_clinic: dentalClinic,
  car_service: carService,
  photography,
  other: null,
};
