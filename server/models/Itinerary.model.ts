import mongoose, { Schema, Types, type HydratedDocument, type Model } from 'mongoose';

export const ITINERARY_STATUS_VALUES = ['draft', 'planned', 'archived'] as const;
export const BUDGET_SCOPE_VALUES = ['group', 'per-person'] as const;
export const BUDGET_FLEXIBILITY_VALUES = ['strict', 'moderate', 'flexible'] as const;
export const ACCOMMODATION_TIER_VALUES = ['budget', 'standard', 'premium'] as const;
export const PRIORITY_BALANCE_VALUES = [
  'affordability',
  'balanced',
  'comfort',
  'sightseeing',
] as const;
export const TRANSPORT_MODE_VALUES = [
  'train',
  'bus',
  'public-transport',
  'private-cab',
  'rental-vehicle',
  'personal-vehicle',
  'flexible',
] as const;
export const TRANSPORT_COST_BASIS_VALUES = ['estimated', 'verified-user-data'] as const;
export const TRAVEL_COMPANION_VALUES = ['solo', 'couple', 'family', 'friends', 'group'] as const;
export const TRAVEL_PACE_VALUES = ['relaxed', 'balanced', 'packed'] as const;
export const TRIP_INTEREST_VALUES = [
  'temples-pilgrimage',
  'beaches',
  'nature-waterfalls',
  'wildlife',
  'historical-places',
  'local-food',
  'culture-festivals',
  'adventure',
  'shopping',
  'family-friendly',
  'lesser-known',
] as const;

export interface IItineraryDayStop {
  dayNumber: number;
  title: string;
  destinationSlug?: string;
  activities: string[];
  notes?: string;
}

export interface IItinerary {
  userId?: Types.ObjectId | null;
  title: string;
  status: (typeof ITINERARY_STATUS_VALUES)[number];
  startingCity: string;
  destinationSlugs: string[];
  customDestinationNotes?: string;
  timingMode: 'dates' | 'duration';
  startDate?: Date;
  endDate?: Date;
  durationDays: number;
  travelers: {
    adults: number;
    children: number;
  };
  budget: {
    amountInr: number;
    scope: (typeof BUDGET_SCOPE_VALUES)[number];
    includesTravelToOdisha: boolean;
    flexibility: (typeof BUDGET_FLEXIBILITY_VALUES)[number];
    accommodationTier: (typeof ACCOMMODATION_TIER_VALUES)[number];
    priorityBalance: (typeof PRIORITY_BALANCE_VALUES)[number];
  };
  transportation: {
    mode: (typeof TRANSPORT_MODE_VALUES)[number];
    costBasis: (typeof TRANSPORT_COST_BASIS_VALUES)[number];
    notes?: string;
  };
  style: {
    interests: (typeof TRIP_INTEREST_VALUES)[number][];
    travelCompanion: (typeof TRAVEL_COMPANION_VALUES)[number];
    travelPace: (typeof TRAVEL_PACE_VALUES)[number];
    dietaryRequirements?: string;
    accessibilityRequirements?: string;
  };
  days: IItineraryDayStop[];
  createdAt?: Date;
  updatedAt?: Date;
}

export type ItineraryDocument = HydratedDocument<IItinerary>;

const itineraryDayStopSchema = new Schema<IItineraryDayStop>(
  {
    dayNumber: {
      type: Number,
      required: true,
      min: [1, 'Day number must be at least 1'],
      max: [30, 'Day number cannot exceed 30'],
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: [160, 'Day title must be 160 characters or fewer'],
    },
    destinationSlug: {
      type: String,
      trim: true,
      lowercase: true,
    },
    activities: {
      type: [String],
      default: [],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Day notes must be 500 characters or fewer'],
    },
  },
  { _id: false },
);

const itinerarySchema = new Schema<IItinerary>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    title: {
      type: String,
      required: [true, 'Itinerary title is required'],
      trim: true,
      minlength: [3, 'Itinerary title must be at least 3 characters'],
      maxlength: [140, 'Itinerary title must be 140 characters or fewer'],
    },
    status: {
      type: String,
      enum: ITINERARY_STATUS_VALUES,
      default: 'draft',
    },
    startingCity: {
      type: String,
      required: [true, 'Starting city is required'],
      trim: true,
      minlength: [2, 'Starting city must be at least 2 characters'],
      maxlength: [80, 'Starting city must be 80 characters or fewer'],
    },
    destinationSlugs: {
      type: [String],
      default: [],
    },
    customDestinationNotes: {
      type: String,
      trim: true,
      maxlength: [240, 'Custom destination notes must be 240 characters or fewer'],
    },
    timingMode: {
      type: String,
      enum: ['dates', 'duration'],
      required: true,
      default: 'duration',
    },
    startDate: {
      type: Date,
    },
    endDate: {
      type: Date,
      validate: {
        validator(this: unknown, value: Date | undefined) {
          const doc = this as Partial<IItinerary>;
          if (!value || !doc.startDate) return true;
          return value.getTime() >= doc.startDate.getTime();
        },
        message: 'End date must be on or after start date',
      },
    },
    durationDays: {
      type: Number,
      required: [true, 'Trip duration is required'],
      min: [1, 'Trip duration must be at least 1 day'],
      max: [30, 'Trip duration cannot exceed 30 days'],
      validate: {
        validator: Number.isInteger,
        message: 'Trip duration must be a whole number of days',
      },
    },
    travelers: {
      adults: {
        type: Number,
        required: true,
        min: [1, 'At least 1 adult is required'],
        max: [20, 'Maximum 20 adults supported'],
        validate: {
          validator: Number.isInteger,
          message: 'Adults count must be an integer',
        },
      },
      children: {
        type: Number,
        required: true,
        default: 0,
        min: [0, 'Children count cannot be negative'],
        max: [15, 'Maximum 15 children supported'],
        validate: {
          validator: Number.isInteger,
          message: 'Children count must be an integer',
        },
      },
    },
    budget: {
      amountInr: {
        type: Number,
        required: [true, 'Budget in INR is required'],
        min: [1000, 'Minimum planning budget is 1000 INR'],
        max: [5000000, 'Maximum planning budget is 5000000 INR'],
      },
      scope: {
        type: String,
        enum: BUDGET_SCOPE_VALUES,
        required: true,
      },
      includesTravelToOdisha: {
        type: Boolean,
        required: true,
        default: false,
      },
      flexibility: {
        type: String,
        enum: BUDGET_FLEXIBILITY_VALUES,
        required: true,
      },
      accommodationTier: {
        type: String,
        enum: ACCOMMODATION_TIER_VALUES,
        required: true,
      },
      priorityBalance: {
        type: String,
        enum: PRIORITY_BALANCE_VALUES,
        required: true,
      },
    },
    transportation: {
      mode: {
        type: String,
        enum: TRANSPORT_MODE_VALUES,
        required: true,
      },
      costBasis: {
        type: String,
        enum: TRANSPORT_COST_BASIS_VALUES,
        required: true,
      },
      notes: {
        type: String,
        trim: true,
        maxlength: [240, 'Transportation notes must be 240 characters or fewer'],
      },
    },
    style: {
      interests: {
        type: [
          {
            type: String,
            enum: TRIP_INTEREST_VALUES,
          },
        ],
        validate: {
          validator(items: string[]) {
            return items.length >= 1;
          },
          message: 'At least one travel interest must be selected',
        },
      },
      travelCompanion: {
        type: String,
        enum: TRAVEL_COMPANION_VALUES,
        required: true,
      },
      travelPace: {
        type: String,
        enum: TRAVEL_PACE_VALUES,
        required: true,
      },
      dietaryRequirements: {
        type: String,
        trim: true,
        maxlength: [300, 'Dietary requirements must be 300 characters or fewer'],
      },
      accessibilityRequirements: {
        type: String,
        trim: true,
        maxlength: [300, 'Accessibility requirements must be 300 characters or fewer'],
      },
    },
    days: {
      type: [itineraryDayStopSchema],
      default: [],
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

itinerarySchema.index({ userId: 1, createdAt: -1 });
itinerarySchema.index({ status: 1, createdAt: -1 });
itinerarySchema.index({ destinationSlugs: 1 });

export const ItineraryModel: Model<IItinerary> =
  (mongoose.models.Itinerary as Model<IItinerary> | undefined) ??
  mongoose.model<IItinerary>('Itinerary', itinerarySchema);
