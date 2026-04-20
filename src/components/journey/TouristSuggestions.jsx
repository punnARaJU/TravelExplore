import React, { useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, MapPin, Loader2, Camera, Utensils, Landmark, ShoppingBag, Trees } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { travelExplore } from "@/api/travelExploreClient";

const categoryIcons = {
  landmark: Landmark,
  nature: Trees,
  food: Utensils,
  shopping: ShoppingBag,
  photography: Camera,
  default: MapPin
};

export default function TouristSuggestions({ destination, startingPoint }) {
  const [suggestions, setSuggestions] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchSuggestions = async () => {
    setLoading(true);
    const result = await travelExplore.integrations.Core.InvokeLLM({
      prompt: `I am traveling from "${startingPoint}" to "${destination}". 
      Please suggest the top 6 must-visit tourist places and attractions at or near "${destination}".
      For each place, provide:
      - name of the place
      - short description (2-3 sentences)
      - category (one of: landmark, nature, food, shopping, photography)
      - best time to visit (morning, afternoon, evening, anytime)`,
      add_context_from_internet: true,
      response_json_schema: {
        type: "object",
        properties: {
          destination_info: {
            type: "string",
            description: "Brief intro about the destination"
          },
          places: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                description: { type: "string" },
                category: { type: "string" },
                best_time: { type: "string" }
              }
            }
          }
        }
      }
    });
    setSuggestions(result);
    setLoading(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-amber-500" />
          Places to Visit
        </h3>
        {!suggestions && (
          <Button 
            onClick={fetchSuggestions}
            disabled={loading}
            size="sm"
            className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin mr-1" />
            ) : (
              <Sparkles className="h-4 w-4 mr-1" />
            )}
            {loading ? 'Finding places...' : 'Get Suggestions'}
          </Button>
        )}
      </div>

      {!suggestions && !loading && (
        <Card className="border-dashed border-2 border-slate-200 bg-gradient-to-br from-amber-50/50 to-orange-50/50">
          <CardContent className="py-8 text-center">
            <Sparkles className="h-10 w-10 text-amber-400 mx-auto mb-3" />
            <p className="text-slate-600 font-medium">Discover amazing places at {destination}</p>
            <p className="text-sm text-slate-400 mt-1">Click the button above to get AI-powered suggestions</p>
          </CardContent>
        </Card>
      )}

      {loading && (
        <Card className="border-0 shadow-md">
          <CardContent className="py-12 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-amber-500 mx-auto mb-3" />
            <p className="text-slate-600">Finding the best places to visit...</p>
            <p className="text-sm text-slate-400 mt-1">This may take a few seconds</p>
          </CardContent>
        </Card>
      )}

      <AnimatePresence>
        {suggestions && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            {suggestions.destination_info && (
              <Card className="border-0 shadow-md bg-gradient-to-br from-amber-50 to-orange-50">
                <CardContent className="p-4">
                  <p className="text-sm text-slate-600">{suggestions.destination_info}</p>
                </CardContent>
              </Card>
            )}

            <div className="grid gap-3">
              {suggestions.places?.map((place, index) => {
                const IconComponent = categoryIcons[place.category] || categoryIcons.default;
                return (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card className="border-0 shadow-md hover:shadow-lg transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className="p-2.5 rounded-xl bg-gradient-to-br from-amber-100 to-orange-100 text-amber-600">
                            <IconComponent className="h-5 w-5" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="font-semibold text-slate-800">{place.name}</h4>
                              <Badge variant="outline" className="text-xs shrink-0">
                                {place.best_time}
                              </Badge>
                            </div>
                            <p className="text-sm text-slate-500 mt-1">{place.description}</p>
                            <Badge className="mt-2 bg-slate-100 text-slate-600 text-xs capitalize">
                              {place.category}
                            </Badge>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>

            <Button 
              variant="outline" 
              onClick={fetchSuggestions}
              className="w-full"
            >
              <Sparkles className="h-4 w-4 mr-2" />
              Refresh Suggestions
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
