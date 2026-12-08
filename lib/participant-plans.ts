import type { ApplicationPaymentStatus, ApplicationStatus, ProfessionalCategory } from "@prisma/client";

export const conferenceWorkshops = [
  { slug: "research-paper-development", title: "Paper Development Workshop", time: "10:00 am–12:30 pm IST", faculty: "Prof. Kirankumar Momaya and Prof. Snehal Awate" },
  { slug: "teaching-entrepreneurship", title: "Teaching Entrepreneurship in the Age of AI", time: "2:00–4:30 pm IST", faculty: "Prof. Sankalp Pratap" },
] as const;

export function hostelEligible(category: ProfessionalCategory, status: ApplicationStatus) {
  return category === "STUDENT" || category === "PHD_SCHOLAR" || category === "PROFESSOR" ||
    status === "ATTENDEE" || status === "REJECTED";
}

export function presenterFormat(status: ApplicationStatus) {
  if (status === "SHORTLISTED_PAPER") return "paper";
  if (status === "SHORTLISTED_POSTER") return "poster";
  return null;
}

export function participantNotice(status: ApplicationStatus, payment: ApplicationPaymentStatus) {
  if (status === "REJECTED") return "We couldn’t offer a presentation slot. You’re invited to join the conference and workshops as an attendee.";
  const format = presenterFormat(status);
  if (!format && status !== "ATTENDEE") return null;
  if (payment === "PAID" || payment === "WAIVED") return "Your conference place is confirmed. View your ticket, QR code and workshop RSVPs.";
  return format ? `Congratulations! Your submission was selected for a ${format} presentation. Confirm your plans and review your registration fee.` : "Confirm your conference plans and review your registration fee.";
}
