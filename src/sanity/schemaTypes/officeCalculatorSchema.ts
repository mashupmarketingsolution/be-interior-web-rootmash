import { banglaText, banglaList } from "./banglaFields";
import { defineField, defineType } from "sanity";
import { packageLabel } from "../../lib/price";
import { Building2 } from "lucide-react";

export const OfficePackageSchema = defineType({
  name: "officePackageType",
  title: "Office Package Type",
  type: "document",
  icon: Building2,

  fields: [
    defineField({name:"enabled",title:"Show package",type:"boolean",initialValue:true}),
    defineField({name:"sortOrder",title:"Display order",type:"number",initialValue:0}),
    defineField({name:"featured",title:"Highlight package",type:"boolean"}),
    defineField({name:"priceOnRequest",title:"Hide price (Call us for budget)",description:"ON: visitors see 'Call us for budget' and the call button instead of an amount. Saved prices are kept. Publish to apply.",type:"boolean",initialValue:false}),
    banglaText("description", "Package description"),
    banglaList("inclusions", "Inclusions"),
    banglaList("exclusions", "Exclusions"),
    banglaList("marketingFeatures", "Website package features"),
    defineField({name:"marketingFeatures",title:"Website package features",type:"array",of:[{type:"string"}]}),
    defineField({name:"marketingImage",title:"Website package image",type:"image",options:{hotspot:true}}),

    defineField({
      name: "packagename",
      title: "Package Name",
      type: "string",
      validation: (r) => r.required(),
    }),

    defineField({
      name: "ratePerSft",
      title: "Rate Per Sft",
      type: "number",
      validation: (r) => r.required().min(0),
    }),

    defineField({
      name: "description",
      title: "Package Description",
      type: "text",
    }),

    defineField({
      name: "inclusions",
      title: "Inclusions",
      type: "array",
      of: [{ type: "string" }],
    }),

    defineField({
      name: "exclusions",
      title: "Exclusions",
      type: "array",
      of: [{ type: "string" }],
    }),

    defineField({
      name: "addOns",
      title: "Optional Add-ons",
      type: "array",
      of: [
        {
          type: "object",
          title: "Add-on",
          fields: [
            defineField({
              name: "name",
              title: "Add-on Name",
              type: "string",
              validation: (r) => r.required(),
            }),

            defineField({
              name: "price",
              title: "Add-on Price",
              type: "number",
              validation: (r) => r.required().min(0),
            }),
          ],

          preview: {
            select: {
              title: "name",
              subtitle: "price",
            },

            prepare(selection) {
              const { title, subtitle } = selection;

              return {
                title,
                subtitle: subtitle ? `BDT ${subtitle}` : "",
              };
            },
          },
        },
      ],
    }),
  ],

  preview: {
    select: {
      title: "packagename",
      subtitle: "ratePerSft",
    },

    prepare(selection) {
      const { title, subtitle } = selection;

      return {
        title: packageLabel(title),
        subtitle: subtitle ? `BDT ${subtitle}/sft` : "",
      };
    },
  },
});
