import mongoose, { Schema, type HydratedDocument, type Model } from 'mongoose';

export const TOURISM_CATEGORY_VALUES = [
  'temples-pilgrimage',
  'heritage-architecture',
  'beaches-coastlines',
  'wildlife-nature',
  'waterfalls-hills',
  'arts-crafts-culture',
] as const;

export const ODISHA_REGION_VALUES = [
  'coastal-odisha',
  'central-odisha',
  'northern-odisha',
  'western-odisha',
  'southern-coast',
  'southern-highlands',
] as const;

export const BUDGET_TIER_VALUES = [
  'budget-friendly',
  'mid-range',
  'comfort-resort',
] as const;

export type TourismCategorySlug = (typeof TOURISM_CATEGORY_VALUES)[number];
export type OdishaRegionSlug = (typeof ODISHA_REGION_VALUES)[number];
export type BudgetTierSlug = (typeof BUDGET_TIER_VALUES)[number];

export interface IDestinationAttraction {
  name: string;
  summary: string;
}

export interface IDestination {
  slug: string;
  name: string;
  location: string;
  district: string;
  regionSlug: OdishaRegionSlug;
  region: string;
  category: TourismCategorySlug;
  categoryLabel: string;
  budgetTier: BudgetTierSlug;
  budgetTierLabel: string;
  shortDescription: string;
  overview: string;
  attractions: IDestinationAttraction[];
  suggestedDuration: string;
  suggestedDaysMin: number;
  suggestedDaysMax: number;
  seasonalGuidance: string;
  travelStyle: string;
  travelTips: string[];
  nearbySlugs: string[];
  image: string;
  imageAlt: string;
  imageAttribution: string;
  featured: boolean;
  coordinates?: {
    lat: number;
    lng: number;
  };
  createdAt?: Date;
  updatedAt?: Date;
}

export type DestinationDocument = HydratedDocument<IDestination>;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const attractionSchema = new Schema<IDestinationAttraction>(
  {
    name: {
      type: String,
      required: [true, 'Attraction name is required'],
      trim: true,
      maxlength: [140, 'Attraction name must be 140 characters or fewer'],
    },
    summary: {
      type: String,
      required: [true, 'Attraction summary is required'],
      trim: true,
      maxlength: [400, 'Attraction summary must be 400 characters or fewer'],
    },
  },
  { _id: false },
);

const destinationSchema = new Schema<IDestination>(
  {
    slug: {
      type: String,
      required: [true, 'Destination slug is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [SLUG_PATTERN, 'Slug must be lowercase alphanumeric words separated by hyphens'],
      maxlength: [100, 'Slug must be 100 characters or fewer'],
    },
    name: {
      type: String,
      required: [true, 'Destination name is required'],
      trim: true,
      minlength: [2, 'Destination name must be at least 2 characters'],
      maxlength: [120, 'Destination name must be 120 characters or fewer'],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      maxlength: [140, 'Location must be 140 characters or fewer'],
    },
    district: {
      type: String,
      required: [true, 'District is required'],
      trim: true,
      maxlength: [140, 'District must be 140 characters or fewer'],
    },
    regionSlug: {
      type: String,
      required: [true, 'Region slug is required'],
      enum: {
        values: ODISHA_REGION_VALUES,
        message: 'Invalid Odisha region slug',
      },
    },
    region: {
      type: String,
      required: [true, 'Region label is required'],
      trim: true,
      maxlength: [80, 'Region label must be 80 characters or fewer'],
    },
    category: {
      type: String,
      required: [true, 'Tourism category is required'],
      enum: {
        values: TOURISM_CATEGORY_VALUES,
        message: 'Invalid tourism category slug',
      },
    },
    categoryLabel: {
      type: String,
      required: [true, 'Category label is required'],
      trim: true,
      maxlength: [80, 'Category label must be 80 characters or fewer'],
    },
    budgetTier: {
      type: String,
      required: [true, 'Budget tier is required'],
      enum: {
        values: BUDGET_TIER_VALUES,
        message: 'Invalid budget tier',
      },
    },
    budgetTierLabel: {
      type: String,
      required: [true, 'Budget tier label is required'],
      trim: true,
      maxlength: [60, 'Budget tier label must be 60 characters or fewer'],
    },
    shortDescription: {
      type: String,
      required: [true, 'Short description is required'],
      trim: true,
      maxlength: [320, 'Short description must be 320 characters or fewer'],
    },
    overview: {
      type: String,
      required: [true, 'Overview is required'],
      trim: true,
      maxlength: [1500, 'Overview must be 1500 characters or fewer'],
    },
    attractions: {
      type: [attractionSchema],
      default: [],
      validate: {
        validator(items: IDestinationAttraction[]) {
          return items.length >= 1;
        },
        message: 'Destination must include at least one attraction',
      },
    },
    suggestedDuration: {
      type: String,
      required: [true, 'Suggested duration label is required'],
      trim: true,
      maxlength: [60, 'Suggested duration must be 60 characters or fewer'],
    },
    suggestedDaysMin: {
      type: Number,
      required: [true, 'Minimum suggested days is required'],
      min: [0.5, 'Minimum suggested days must be at least 0.5'],
      max: [14, 'Minimum suggested days cannot exceed 14'],
    },
    suggestedDaysMax: {
      type: Number,
      required: [true, 'Maximum suggested days is required'],
      min: [0.5, 'Maximum suggested days must be at least 0.5'],
      max: [14, 'Maximum suggested days cannot exceed 14'],
      validate: {
        validator(this: unknown, value: number) {
          const doc = this as Partial<IDestination>;
          return typeof doc.suggestedDaysMin !== 'number' || value >= doc.suggestedDaysMin;
        },
        message: 'Maximum suggested days must be greater than or equal to minimum suggested days',
      },
    },
    seasonalGuidance: {
      type: String,
      required: [true, 'Seasonal guidance is required'],
      trim: true,
      maxlength: [600, 'Seasonal guidance must be 600 characters or fewer'],
    },
    travelStyle: {
      type: String,
      required: [true, 'Travel style is required'],
      trim: true,
      maxlength: [200, 'Travel style must be 200 characters or fewer'],
    },
    travelTips: {
      type: [String],
      default: [],
    },
    nearbySlugs: {
      type: [String],
      default: [],
    },
    image: {
      type: String,
      required: [true, 'Image path is required'],
      trim: true,
    },
    imageAlt: {
      type: String,
      required: [true, 'Image alt text is required'],
      trim: true,
      maxlength: [260, 'Image alt text must be 260 characters or fewer'],
    },
    imageAttribution: {
      type: String,
      required: [true, 'Image attribution is required'],
      trim: true,
      maxlength: [200, 'Image attribution must be 200 characters or fewer'],
    },
    featured: {
      type: Boolean,
      default: false,
    },
    coordinates: {
      type: new Schema(
        {
          lat: {
            type: Number,
            required: true,
            min: [-90, 'Latitude must be between -90 and 90'],
            max: [90, 'Latitude must be between -90 and 90'],
          },
          lng: {
            type: Number,
            required: true,
            min: [-180, 'Longitude must be between -180 and 180'],
            max: [180, 'Longitude must be between -180 and 180'],
          },
        },
        { _id: false },
      ),
      required: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        ret.id = String(ret._id);
        delete ret._id;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret: Record<string, unknown>) {
        ret.id = String(ret._id);
        delete ret._id;
        return ret;
      },
    },
  },
);

// Query-aligned indexes for filtering, sorting, and full-text search
destinationSchema.index({ category: 1, regionSlug: 1, budgetTier: 1 });
destinationSchema.index({ featured: -1, name: 1 });
destinationSchema.index({ suggestedDaysMin: 1, suggestedDaysMax: 1 });
destinationSchema.index(
  {
    name: 'text',
    location: 'text',
    district: 'text',
    region: 'text',
    shortDescription: 'text',
    'attractions.name': 'text',
  },
  {
    name: 'destination_text_search',
    weights: {
      name: 10,
      location: 6,
      district: 5,
      region: 4,
      'attractions.name': 4,
      shortDescription: 2,
    },
  },
);

export const DestinationModel: Model<IDestination> =
  (mongoose.models.Destination as Model<IDestination> | undefined) ??
  mongoose.model<IDestination>('Destination', destinationSchema);
