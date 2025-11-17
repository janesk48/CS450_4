import React, { Component } from "react";
import * as d3 from "d3";

class InteractiveStreamGraph extends Component {

  componentDidUpdate() {
    const chartData = this.props.csvData;

    if (!chartData || chartData.length === 0) return;

    const llmModels = [
      "GPT-4",
      "Gemini",
      "PaLM-2",
      "Claude",
      "LLaMA-3.1"
    ];

    const colors = {
      "GPT-4": "#e41a1c",
      Gemini: "#377eb8",
      "PaLM-2": "#4daf4a",
      Claude: "#984ea3",
      "LLaMA-3.1": "#ff7f00"
    };

    // SVG sizing
    const width = 600;
    const height = 360;
    const margin = { top: 40, right: 150, bottom: 40, left: 50 };

    const svg = d3.select(".svg_parent");
    svg
      .attr("width", width)
      .attr("height", height)
      .selectAll("*")
      .remove();

    const data = chartData
      .map((row) => ({
        date: row.Date,
        "GPT-4": +row["GPT-4"],
        Gemini: +row["Gemini"],
        "PaLM-2": +row["PaLM-2"],
        Claude: +row["Claude"],
        "LLaMA-3.1": +row["LLaMA-3.1"]
      }))
      .sort((a, b) => a.date - b.date);

    const x = d3.scaleTime()
      .domain(d3.extent(data, d => d.date))
      .range([margin.left, width - margin.right]);

    const stack = d3.stack()
      .keys(llmModels)
      .order(d3.stackOrderNone)
      .offset(d3.stackOffsetWiggle);

    const layers = stack(data);

    const yBounds = [
      d3.min(layers, L => d3.min(L, d => d[0])),
      d3.max(layers, L => d3.max(L, d => d[1]))
    ];

    const pad = (yBounds[1] - yBounds[0]) * 0.05;

    const y = d3.scaleLinear()
      .domain([yBounds[0] - pad, yBounds[1] + pad])
      .range([height - margin.bottom, margin.top]);

    const area = d3.area()
      .curve(d3.curveCatmullRom)
      .x(d => x(d.data.date))
      .y0(d => y(d[0]))
      .y1(d => y(d[1]));

    const g = svg.append("g");

    let tooltip = d3.select("body").select(".stream-tooltip");
    if (tooltip.empty()) {
      tooltip = d3
        .select("body")
        .append("div")
        .attr("class", "stream-tooltip")
        .style("position", "absolute")
        .style("pointer-events", "none")
        .style("background", "white")
        .style("border", "1px solid #ccc")
        .style("padding", "8px")
        .style("border-radius", "4px")
        .style("box-shadow", "0 2px 4px rgba(0,0,0,0.3)")
        .style("display", "none");
    }

    const drawMiniChart = (modelName) => {

      tooltip.selectAll("*").remove();

      const miniW = 230, miniH = 150;
      const m = { top: 20, right: 10, bottom: 30, left: 35 };

      const svgMini = tooltip
        .append("svg")
        .attr("width", miniW)
        .attr("height", miniH);

      const xMini = d3.scaleBand()
        .domain(data.map(d => d.date))
        .range([m.left, miniW - m.right])
        .padding(0.15);

      const yMini = d3.scaleLinear()
        .domain([0, d3.max(data, d => d[modelName])])
        .range([miniH - m.bottom, m.top])
        .nice();

      svgMini.selectAll("rect")
        .data(data)
        .join("rect")
        .attr("x", d => xMini(d.date))
        .attr("y", d => yMini(d[modelName]))
        .attr("width", xMini.bandwidth())
        .attr("height", d => miniH - m.bottom - yMini(d[modelName]))
        .attr("fill", colors[modelName]);

      svgMini.append("g")
        .attr("transform", `translate(0,${miniH - m.bottom})`)
        .call(
          d3.axisBottom(
            d3.scaleTime()
              .domain(d3.extent(data, d => d.date))
              .range([m.left, miniW - m.right])
          )
            .ticks(d3.timeMonth.every(1))
            .tickFormat(d3.timeFormat("%b"))
        )
        .selectAll("text")
        .style("font-size", "8px");

      svgMini.append("g")
        .attr("transform", `translate(${m.left},0)`)
        .call(d3.axisLeft(yMini).ticks(4))
        .selectAll("text")
        .style("font-size", "8px");

      svgMini.append("text")
        .attr("x", miniW / 2)
        .attr("y", m.top / 2)
        .attr("text-anchor", "middle")
        .style("font-size", "11px")
        .text(modelName);
    };

    g.selectAll("path.layer")
      .data(layers)
      .join("path")
      .attr("class", "layer")
      .attr("d", area)
      .attr("fill", L => colors[L.key])
      .attr("opacity", 0.85)
      .on("mouseover", (event, layer) => {
        drawMiniChart(layer.key);
        tooltip.style("display", "block");
      })
      .on("mousemove", (event) => {
        tooltip
          .style("left", `${event.pageX + 40}px`)
          .style("top", `${event.pageY - 20}px`);
      })
      .on("mouseout", () => {
        tooltip.style("display", "none");
      });

    // X-axis
    g.append("g")
      .attr("transform", `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x).tickFormat(d3.timeFormat("%b")));

    // Legend
    const legend = svg.append("g")
      .attr("transform", `translate(${width - margin.right + 20},${margin.top})`);

    llmModels.forEach((name, i) => {
      const item = legend.append("g")
        .attr("transform", `translate(0,${i * 22})`);

      item.append("rect")
        .attr("width", 14)
        .attr("height", 14)
        .attr("fill", colors[name]);

      item.append("text")
        .attr("x", 20)
        .attr("y", 10)
        .style("fontSize", "12px")
        .text(name);
    });
  }

  render() {
    return (
      <svg
        className="svg_parent"
        width={600}
        height={360}
        style={{ marginTop: "80px" }}
      ></svg>
    );
  }
}

export default InteractiveStreamGraph;
