import React from "react";
import Image from "next/image";
import Link from "next/link";
import { getTranslations } from 'next-intl/server';

const Footer = async () => {
  const t = await getTranslations("Footer");

  return (
    <footer className="border-border bg-muted z-10 w-full border-t px-4 py-12 md:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Top Section */}
        <div className="border-border flex flex-col items-center justify-between gap-8 border-b pb-8 md:flex-row md:px-4">
          <div className="flex items-center gap-4">
            <Image
              src={"/images/triptales_full.png"}
              width={400}
              height={400}
              className="h-auto w-[125px] transition-transform duration-300 hover:scale-105 md:w-[200px]"
              alt="TripTales Logo"
              priority
            />
          </div>

          {/* Navigation Links */}
          <div className="flex flex-row flex-wrap justify-center gap-6 text-right md:flex-col md:gap-8">
            <Link
              href="#"
              className="text-primary-dark text-sm transition-colors duration-200 hover:text-foreground"
            >
              {t("about")}
            </Link>
            <Link
              href="#"
              className="text-primary-dark text-sm transition-colors duration-200 hover:text-foreground"
            >
              {t("privacy")}
            </Link>
            <Link
              href="#"
              className="text-primary-dark text-sm transition-colors duration-200 hover:text-foreground"
            >
              {t("terms")}
            </Link>
            <Link
              href="#"
              className="text-primary-dark text-sm transition-colors duration-200 hover:text-foreground"
            >
              {t("contact")}
            </Link>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="mt-8 flex flex-col items-center justify-between gap-4 md:flex-row">
          <p className="text-muted-foreground text-xs md:text-sm">
            © {new Date().getFullYear()} TripTales. {t("rightsReserved")}
          </p>
          <div className="flex items-center gap-3">
            <p className="text-muted-foreground text-xs md:text-sm">
              {t("madeWith")}
              <span className="text-primary-hover mx-1 animate-pulse">❤️</span>
              {t("byTeam")}
            </p>
            {/* Social Icons */}
            <div className="flex gap-3">
              <Link
                href="https://github.com/phil-not-funny/triptales-redone"
                target="_blank"
                className="text-primary-dark transition-colors duration-200 hover:text-foreground"
              >
                <svg
                  className="h-5 w-5"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M12 2C6.475 2 2 6.475 2 12c0 4.42 2.865 8.164 6.839 9.489.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.156-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.833.092-.647.35-1.088.636-1.338-2.22-.252-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12c0-5.525-4.475-10-10-10z" />
                </svg>
              </Link>
            </div>
          </div>
        </div>
        <p className="text-muted-foreground text-sm italic">
          {t("homepagePictureBy")}{" "}
          <Link
            target="_blank"
            className="underline"
            href="https://unsplash.com/de/@neom?utm_content=creditCopyText&utm_medium=referral&utm_source=unsplash"
          >
            NEOM
          </Link>{" "}
          {t("on")}{" "}
          <Link
            target="_blank"
            className="underline"
            href="https://unsplash.com/de/fotos/eine-person-die-auf-einem-felsigen-hugel-steht-gOqBe7ropxM?utm_content=creditCopyText&utm_medium=referral&utm_source=unsplash"
          >
            Unsplash
          </Link>
        </p>
      </div>
    </footer>
  );
};

export default Footer;
