/** How a restaurant owner reaches TableOS. Change it here and every page follows. */
export const CONTACT = {
  phone: "01850064376",
  phoneHref: "tel:+8801850064376",
  emails: [
    "saqlinehussain@gmail.com",
    // The official address. Turn it on once the mailbox exists, because mail
    // sent before that is lost or reaches whoever owns the domain.
    // "support@tableos.app",
  ],
};

/**
 * Personal numbers that receive plan payments with Send Money. The form leaves
 * out a method without a number. With none at all, it asks the owner to call.
 */
export const PAY_TO: Record<"BKASH" | "NAGAD", string> = {
  BKASH: "01850064376",
  NAGAD: "01850064376",
};
