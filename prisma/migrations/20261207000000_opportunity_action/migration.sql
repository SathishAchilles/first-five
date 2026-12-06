-- What First Five recommends for an opportunity: review the ads, improve the page, review the offer or keep investigating.
ALTER TABLE "opportunities" ADD COLUMN "action" TEXT NOT NULL DEFAULT 'improve_page';
