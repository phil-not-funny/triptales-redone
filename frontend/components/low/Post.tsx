import { Calendar, MapPin, Route, Verified } from "lucide-react";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../ui/card";
import { PostResponse, PostResponseSmall } from "@/types/RequestTypes";
import { beautifyDate, formatDateString } from "@/lib/utils";
import Link from "next/link";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../ui/accordion";
import Avatar from "./Avatar";
import { PostControls } from "./PostControls";
import { MarkdownOnly } from "./MarkdownImplementation";
import { PictureGallery } from "./PictureGallery";
import { DayBadge } from "./DayBadge";
import { TripMap } from "./TripMap";
import { dayColor, toDayGroup, toTripGroup } from "@/lib/trip";
//import { useTranslations } from 'next-intl/server';
import { useTranslations } from "next-intl";

interface EmbeddedPostProps {
  // props when embed is true
  post: PostResponseSmall;
  embed: true;
  user?: PostResponseSmall["author"];
}

interface FullPostProps {
  // props when embed is false
  post: PostResponse;
  embed: false;
  user?: PostResponse["author"];
}

export type PostProps = EmbeddedPostProps | FullPostProps;

const Post: React.FC<PostProps> = ({ post, embed }) => {
  const t = useTranslations("Post");
  const tCommon = useTranslations("Common");
  const tMap = useTranslations("Map");

  const mapGroups = embed
    ? []
    : [
        toTripGroup(tMap("wholeTrip"), post.places, post.routes),
        ...post.days.map((day, index) =>
          toDayGroup(
            index,
            `${tCommon("day")} ${index + 1}: ${day.title}`,
            day.places,
            day.routes,
          ),
        ),
      ];
  const hasMap = mapGroups.some((g) => g.places.length + g.routes.length > 0);

  return (
    <Card className="border-border mx-auto mb-6 gap-0 overflow-hidden rounded-xl border py-0 shadow-sm transition-shadow duration-300 hover:shadow-md lg:w-2xl">
      <CardHeader className="border-border relative border-b p-6">
        <CardTitle className="text-foreground mb-2 text-2xl font-semibold">
          {post.title}
        </CardTitle>
        <div className="text-muted-foreground flex items-center p-3 text-sm">
          <div className="flex items-center gap-2">
            <Avatar
              user={post.author}
              linkToProfile
              linkLabel={post.author.username}
              className="h-8! w-8!"
              textClassName="text-sm!"
            />
            <Link
              href={`/user/${post.author.username}`}
              className="text-foreground hover:underline"
            >
              {post.author.username}
            </Link>
            {post.author.verified && (
              <Verified className="text-primary-saturated h-4 w-4" />
            )}
          </div>
          <span className="mx-2">•</span>
          <span>
            {t("postedOn")} {formatDateString(post.createdAt)}
          </span>
        </div>
        <div className="text-muted-foreground bg-muted flex items-center space-x-4 rounded-lg p-3 text-sm">
          <Calendar className="text-muted-foreground h-4 w-4" />
          <div>
            <span className="font-medium">{t("start")}:</span>{" "}
            {formatDateString(post.startDate)}
          </div>
          <div className="bg-border h-2 w-2 rounded-full"></div>
          <div>
            <span className="font-medium">{t("end")}:</span>{" "}
            {formatDateString(post.endDate)}
          </div>
        </div>
      </CardHeader>
      <CardContent data-color-mode="light" className="p-6">
        <PictureGallery
          pictures={
            embed ? (post.picture ? [post.picture] : []) : post.pictures
          }
          alt={post.title}
          className="mb-6"
        />
        <MarkdownOnly source={post.description} />
        {!embed && post.days && post.days.length > 0 && (
          <div className="mt-6">
            <h3 className="text-foreground mb-4 text-lg font-semibold">
              {t("timelineOfDays")}
            </h3>
            <Accordion type="single" collapsible className="w-full">
              {post.days.map((day, index) => (
                <AccordionItem key={index} value={`day-${index}`}>
                  <AccordionTrigger className="text-left">
                    <div className="flex w-full items-center justify-between">
                      <span className="text-foreground flex items-center gap-2 font-medium">
                        <DayBadge
                          label={String(index + 1)}
                          color={dayColor(index)}
                        />
                        {tCommon("day")} {index + 1}: {day.title}
                      </span>
                      <span className="text-muted-foreground text-sm">
                        {beautifyDate(day.date)}
                      </span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <PictureGallery
                      pictures={day.pictures}
                      alt={day.title}
                      className="mb-3"
                    />
                    <MarkdownOnly source={day.description} />
                    {[
                      { Icon: MapPin, entries: day.places },
                      { Icon: Route, entries: day.routes },
                    ].map(
                      ({ Icon, entries }, i) =>
                        entries.length > 0 && (
                          <p
                            key={i}
                            className="text-muted-foreground mt-3 flex items-center gap-2 text-sm"
                          >
                            <Icon className="text-primary-saturated h-4 w-4 shrink-0" />
                            {entries.map((entry) => entry.name).join(" · ")}
                          </p>
                        ),
                    )}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        )}
        {hasMap && (
          <div className="mt-6">
            <h3 className="text-foreground mb-4 text-lg font-semibold">
              {tMap("title")}
            </h3>
            <TripMap groups={mapGroups} className="h-112" />
          </div>
        )}
      </CardContent>

      <CardFooter className="border-border bg-muted flex items-center justify-between border-t p-3!">
        {embed ? (
          <PostControls embed={true} post={post as PostResponseSmall} />
        ) : (
          <PostControls embed={false} post={post as PostResponse} />
        )}
      </CardFooter>
    </Card>
  );
};

export default Post;
